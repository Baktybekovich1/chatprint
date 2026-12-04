"""Streaming parser for Telegram Desktop JSON exports (single chat)."""
from datetime import datetime
from typing import BinaryIO
from urllib.parse import urlsplit

import ijson

from .constants import MAX_PARTICIPANTS
from .errors import ExportError
from .models import Call, Message, ParsedChat, Participant, Reaction
from .text import lemmas

MIN_MESSAGES = 10
DELETED_NAME = "Deleted Account"
UNSUPPORTED_TYPES = {"saved_messages", "bot_chat", "private_channel", "public_channel"}
GROUP_TYPES = {"private_group", "private_supergroup", "public_supergroup"}
MEDIA_TYPES = {
    "voice_message": "voice", "video_message": "video_note", "sticker": "sticker",
    "animation": "gif", "video_file": "video", "audio_file": "audio",
}
MEDIA_FIELDS = (("photo", "photo"), ("file", "file"),
                ("location_information", "location"), ("poll", "poll"))


def _check_type(chat_type) -> None:
    if chat_type in UNSUPPORTED_TYPES:
        raise ExportError("unsupported_chat_type")
    if chat_type in GROUP_TYPES:
        raise ExportError("group_not_supported_yet")


def _flatten_text(raw) -> str:
    if isinstance(raw, str):
        return raw
    if isinstance(raw, list):
        return "".join(p if isinstance(p, str) else str(p.get("text", ""))
                       for p in raw if isinstance(p, (str, dict)))
    return ""


def _domain(url: str) -> str | None:
    url = url.strip()
    if not url:
        return None
    if "://" not in url:
        url = "http://" + url
    try:
        host = urlsplit(url).hostname
    except ValueError:
        return None
    if not host:
        return None
    return host.removeprefix("www.")


def _links(entities) -> tuple[str, ...]:
    out = []
    for e in entities or []:
        if not isinstance(e, dict):
            continue
        kind = e.get("type")
        url = e.get("text") if kind == "link" else e.get("href") if kind == "text_link" else None
        d = _domain(url) if isinstance(url, str) else None
        if d:
            out.append(d)
    return tuple(out)


def _media(m: dict) -> str | None:
    mapped = MEDIA_TYPES.get(m.get("media_type"))
    if mapped:
        return mapped
    for key, name in MEDIA_FIELDS:
        if m.get(key):
            return name
    return None


def _reactions(raw) -> tuple[Reaction, ...]:
    out = []
    for r in raw or []:
        emoji = r.get("emoji")
        if not emoji:
            continue
        ids = tuple(x["from_id"] for x in r.get("recent") or [] if x.get("from_id"))
        out.append(Reaction(emoji, int(r.get("count", 0)), ids))
    return tuple(out)


def _iter_messages(fp: BinaryIO, header: dict):
    """Yield raw message dicts; fill `header` with top-level scalars as they appear."""
    builder = None
    seen_messages = False
    for prefix, event, value in ijson.parse(fp, use_float=True):
        if builder is not None:
            builder.event(event, value)
            if prefix == "messages.item" and event == "end_map":
                yield builder.value
                builder = None
            continue
        if prefix == "messages" and event == "start_array":
            seen_messages = True
        elif prefix == "messages.item" and event == "start_map":
            builder = ijson.ObjectBuilder()
            builder.event(event, value)
        elif prefix == "chats":
            raise ExportError("full_account_export")
        elif prefix in ("name", "type", "id") and event in ("string", "number"):
            header[prefix] = value
            if prefix == "type":
                _check_type(value)
    if not seen_messages:
        raise ExportError("not_json")


def _reply_id(v):
    return v if isinstance(v, int) and not isinstance(v, bool) else None


def parse_export(fp: BinaryIO) -> ParsedChat:
    header: dict = {}
    names: dict[str, str] = {}
    order: list[str] = []
    messages: list[Message] = []
    calls: list[Call] = []
    try:
        for m in _iter_messages(fp, header):
            if not isinstance(m, dict):
                continue
            kind = m.get("type")
            if kind == "service" and m.get("action") == "phone_call":
                aid = m.get("actor_id")
                if not aid:
                    continue
                dur = int(m.get("duration_seconds") or 0)
                reason = m.get("discard_reason")
                outcome = ("missed" if reason == "missed" else "busy" if reason == "busy"
                           else "completed" if dur > 0 else "missed")
                calls.append(Call(aid, datetime.fromisoformat(m["date"]), dur, outcome))
                continue
            if kind != "message":
                continue
            author = m.get("from_id")
            if not author:
                continue
            if author not in names:
                names[author] = ""
                order.append(author)
            if m.get("from"):
                names[author] = m["from"]
            text = _flatten_text(m.get("text"))
            messages.append(Message(
                id=int(m["id"]), author=author, ts=datetime.fromisoformat(m["date"]),
                text=text, lemmas=lemmas(text),
                reply_to=_reply_id(m.get("reply_to_message_id")),
                edited="edited" in m,
                forwarded_from=m.get("forwarded_from"),
                media=_media(m),
                duration=int(m.get("duration_seconds") or 0),
                sticker_emoji=m.get("sticker_emoji"),
                links=_links(m.get("text_entities")),
                reactions=_reactions(m.get("reactions")),
            ))
    except (ijson.JSONError, UnicodeDecodeError, KeyError, ValueError, TypeError,
            AttributeError) as e:
        raise ExportError("not_json") from e
    _check_type(header.get("type"))
    try:
        chat_id = int(header.get("id", 0))
    except (ValueError, TypeError, OverflowError) as e:
        raise ExportError("not_json") from e
    if len(order) > MAX_PARTICIPANTS:
        raise ExportError("group_not_supported_yet")
    if len(messages) < MIN_MESSAGES:
        raise ExportError("empty_chat")
    messages.sort(key=lambda x: (x.ts, x.id))
    return ParsedChat(
        chat_id=chat_id, name=str(header.get("name") or ""),
        chat_type=str(header.get("type") or ""),
        participants=[Participant(a, names[a] or DELETED_NAME) for a in order],
        messages=messages, calls=calls)
