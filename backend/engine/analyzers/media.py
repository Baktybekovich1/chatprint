"""Section `media`: voice/video notes, stickers, attachments, links, forwards."""
from collections import Counter

from engine.analyzers import per_pid
from engine.context import Context

_COUNTED = {"photo": "photos", "video": "videos", "gif": "gifs", "location": "locations",
            "poll": "polls", "sticker": "stickers"}


def _top(counter: Counter, n: int) -> list[list]:
    # Count desc, then value asc.
    return [[v, c] for v, c in sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))[:n]]


def analyze(ctx: Context) -> dict:
    out = {k: per_pid(ctx) for k in ("stickers", "photos", "videos", "gifs", "files",
                                     "locations", "polls", "links", "forwarded")}
    voice = per_pid(ctx, lambda: {"count": 0, "seconds": 0})
    notes = per_pid(ctx, lambda: {"count": 0, "seconds": 0})
    sticker_c = per_pid(ctx, Counter)
    domain_c = per_pid(ctx, Counter)
    source_c = per_pid(ctx, Counter)
    for m in ctx.chat.messages:
        p = m.author
        if p not in voice:
            continue
        if m.media in ("voice", "video_note"):
            bucket = voice if m.media == "voice" else notes
            bucket[p]["count"] += 1
            bucket[p]["seconds"] += m.duration
        elif m.media in _COUNTED:
            out[_COUNTED[m.media]][p] += 1
            if m.media == "sticker" and m.sticker_emoji:
                sticker_c[p][m.sticker_emoji] += 1
        elif m.media in ("file", "audio"):
            out["files"][p] += 1
        out["links"][p] += len(m.links)
        domain_c[p].update(m.links)
        if m.forwarded_from:
            out["forwarded"][p] += 1
            source_c[p][m.forwarded_from] += 1
    return {"voice": voice, "video_notes": notes, **out,
            "top_stickers": {p: _top(c, 5) for p, c in sticker_c.items()},
            "link_domains": {p: _top(c, 10) for p, c in domain_c.items()},
            "forwarded_sources": {p: _top(c, 10) for p, c in source_c.items()}}
