"""Streaming parser for WhatsApp text exports (Android .txt, iOS _chat.txt)."""
import hashlib
import io
import re
from datetime import datetime
from typing import BinaryIO

from engine.errors import ExportError
from engine.importers.telegram import MIN_MESSAGES, _domain
from engine.models import Call, Message, ParsedChat, Participant
from engine.importers import whatsapp_locale as loc
from engine.text import lemmas

# Invisible direction marks WhatsApp sprinkles in; narrow/no-break spaces become plain spaces.
_MARKS = dict.fromkeys(map(ord, "‎‏‪‫‬‭‮"), None)
_SPACES = {0x202F: " ", 0x00A0: " ", 0x2009: " "}
_TRANS = {**_MARKS, **_SPACES}

_DATE = r"(\d{1,4})([./-])(\d{1,2})\2(\d{1,4})"
_TIME = r"(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AaPp])\.?\s?[Mm]\.?)?"
_ANDROID = re.compile(rf"^{_DATE}\.?,?\s+{_TIME}\s+-\s+(.*)$")
_IOS = re.compile(rf"^\[{_DATE}\.?,?\s+{_TIME}\]\s*(.*)$")
_AUTHOR = re.compile(r"^([^:]{1,100}?):(?:\s(.*))?$")
_QUOTES = ("\"", "«", "“", "„")
_URL = re.compile(r"(?:https?://|www\.)[^\s<>]+", re.IGNORECASE)
_ATTACH_MEDIA = (("PHOTO", "photo"), ("VIDEO", "video"), ("AUDIO", "audio"), ("PTT", "voice"),
                 ("STICKER", "sticker"), ("GIF", "gif"))
_EXT_MEDIA = {"jpg": "photo", "jpeg": "photo", "png": "photo", "webp": "photo", "heic": "photo",
              "mp4": "video", "mov": "video", "3gp": "video", "opus": "voice", "ogg": "voice",
              "mp3": "audio", "m4a": "audio", "aac": "audio", "gif": "gif"}
_MAX_AUTHOR_FIRSTS = 100


_TRANS_INNER = {**{c: None for c in range(0x202A, 0x202F)}, **_SPACES}


def _clean(line: str) -> str:
    # Keep U+200E/U+200F inside the text: on iOS they flag placeholders and system notices.
    line = line.lstrip("\u200e\u200f\u202a\u202b\u202c\u202d\u202e")
    return line.translate(_TRANS_INNER)


def _header(line: str):
    """Return (date_parts, time_parts, rest) for a message header line, else None."""
    if not line or not (line[0].isdigit() or line[0] == "["):
        return None
    m = _IOS.match(line) or _ANDROID.match(line)
    if not m:
        return None
    g = m.groups()
    return (g[0], g[2], g[3], g[1]), g[4:8], g[8]


_LRM = ("\u200e", "\u200f")
_STRIP_MARKS = {0x200E: None, 0x200F: None}


def _media_from_name(name: str) -> str:
    up = name.upper()
    for key, media in _ATTACH_MEDIA:
        if key in up:
            return media
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    return _EXT_MEDIA.get(ext, "file")


def _classify(text: str):
    """-> ('skip',) | ('call',) | ('msg', text, media, edited)"""
    marked = text.lstrip().startswith(_LRM)
    t = text.translate(_STRIP_MARKS).strip()
    if loc.DELETED_RE.fullmatch(t) or loc.SYSTEM_RE.match(t):
        return ("skip",)
    if loc.MISSED_RE.match(t):
        return ("call", 0, "missed")
    c = loc.CALL_RE.match(t)
    if c and "\n" not in t:
        rest = t[c.end():].lstrip(" ,")
        dur = loc.call_duration(rest)
        if dur:
            return ("call", dur, "completed")
        if not rest or loc.NO_ANSWER_RE.search(rest):
            return ("call", 0, "busy" if re.search("занято|busy", rest, re.I) else "missed")
    if loc.MEDIA_OMITTED_RE.fullmatch(t):
        return ("msg", "", "file", False)
    for media, rx in loc.TYPED_OMITTED:
        if rx.fullmatch(t):
            return ("msg", "", media, False)
    m = loc.ATTACHED_RE.fullmatch(t)
    if m:
        return ("msg", "", _media_from_name(m.group(1)), False)
    m = loc.FILE_ATTACHED_RE.match(t)
    if m and "\n" not in t:
        return ("msg", "", _media_from_name(t.rsplit("(", 1)[0].strip()), False)
    if marked and not loc.EDITED_SUFFIX_RE.search(t):
        return ("skip",)  # iOS system notice (group events etc.), not a user message
    edited = False
    e = loc.EDITED_SUFFIX_RE.search(t)
    if e:
        t, edited = t[:e.start()].rstrip(), True
    return ("msg", t, None, edited)


def _links(text: str) -> tuple[str, ...]:
    out = []
    for u in _URL.findall(text):
        d = _domain(u.rstrip(".,;:!?)\"'"))
        if d:
            out.append(d)
    return tuple(out)


def _ts(date, tm, day_first: bool) -> datetime:
    a, b, c, _sep = date
    if len(a) == 4:
        y, mo, d = int(a), int(b), int(c)
    else:
        x, y_ = int(a), int(b)
        d, mo = (x, y_) if day_first else (y_, x)
        if int(a) > 12:
            d, mo = x, y_
        elif int(b) > 12:
            d, mo = y_, x
        y = int(c)
        if len(c) <= 2:
            y += 2000
    h, mi, s, ap = int(tm[0]), int(tm[1]), int(tm[2] or 0), tm[3]
    if ap:
        h = h % 12 + (12 if ap.lower() == "p" else 0)
    return datetime(y, mo, d, h, mi, s)


def _read_records(fp: BinaryIO):
    """Stream lines; return (records, day_first_seen, month_first_seen)."""
    records: list = []  # [date, time, author, [lines]]
    cur = None
    a_big = b_big = False
    wrapper = io.TextIOWrapper(fp, encoding="utf-8-sig", errors="strict", newline=None)
    headers = 0
    try:
        for raw in wrapper:
            line = _clean(raw.rstrip("\n"))
            h = _header(line)
            if h is None:
                if cur is not None:
                    cur[3].append(line)
                continue
            headers += 1
            date, tm, rest = h
            if len(date[0]) <= 2:
                a_big |= int(date[0]) > 12
                b_big |= int(date[1]) > 12
            am = _AUTHOR.match(rest)
            # Subject changes quote the new title, which may itself contain ": ".
            if not am or any(q in am.group(1) for q in _QUOTES):
                cur = None  # system line
                continue
            cur = [date, tm, am.group(1).strip(" \u200e\u200f"), [am.group(2) or ""]]
            records.append(cur)
    finally:
        wrapper.detach()
    return records, headers, (b_big and not a_big)


def parse_whatsapp(fp: BinaryIO) -> ParsedChat:
    try:
        records, headers, month_first = _read_records(fp)
    except UnicodeDecodeError as e:
        raise ExportError("not_json") from e
    if headers == 0:
        raise ExportError("not_json")
    names: list[str] = []
    seen: set[str] = set()
    messages: list[Message] = []
    calls: list[Call] = []
    for date, tm, author, lines in records:
        try:
            ts = _ts(date, tm, not month_first)
        except ValueError:
            continue
        kind = _classify("\n".join(lines))
        if kind[0] == "skip" or not author:
            continue
        pid = "wa:" + author
        if kind[0] == "call":
            calls.append(Call(pid, ts, kind[1], kind[2]))
        else:
            _, text, media, edited = kind
            if not text and not media:
                continue
            messages.append(Message(
                id=len(messages) + 1, author=pid, ts=ts, text=text, lemmas=lemmas(text),
                edited=edited, media=media, links=_links(text)))
        if author not in seen:
            seen.add(author)
            names.append(author)
    if len(messages) < MIN_MESSAGES:
        raise ExportError("empty_chat")
    authors = {m.author for m in messages}
    parts = [Participant("wa:" + n, n) for n in names if "wa:" + n in authors]
    digest = hashlib.sha1("\n".join(sorted(p.name for p in parts)).encode()).digest()
    chat_id = (int.from_bytes(digest[:8], "big") >> 2) or 1
    name = " & ".join(p.name for p in parts) if len(parts) == 2 else ""
    messages.sort(key=lambda x: (x.ts, x.id))
    calls = [c for c in calls if c.author in authors]
    return ParsedChat(chat_id=chat_id, name=name, chat_type="whatsapp", participants=parts,
                      messages=messages, calls=calls, source="whatsapp")
