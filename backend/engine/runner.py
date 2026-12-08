"""Runs every analyzer and assembles the report."""
from collections.abc import Callable

from engine.analyzers import BASE_ANALYZERS, DERIVED_ANALYZERS
from engine.analyzers import interactions
from engine.context import build_context
from engine.group import is_group, shown_ids, trim
from engine.models import ParsedChat
from engine.timeutil import date_key

# Base analyzers grouped by progress stage; "charts" also runs the derived sections.
_STAGES = {
    "count": ["volume", "initiative", "response", "activity", "night", "media", "calls",
              "reactions", "replies"],
    "words": ["words", "contagious", "emoji", "laughter", "affection", "style"],
    "charts": ["dynamics", "records"],
}


def _unavailable(chat: ParsedChat) -> list[str]:
    """Section keys the source has no data for (sections stay in the report, empty)."""
    if chat.source != "whatsapp":
        return []
    return ["reactions", "replies", *([] if chat.calls else ["calls"])]


def run_all(chat: ParsedChat, on_stage: Callable[[str], None] | None = None) -> dict:
    ctx = build_context(chat)
    sections: dict = {}
    for stage, keys in _STAGES.items():
        if on_stage:
            on_stage(stage)
        for key in keys:
            sections[key] = BASE_ANALYZERS[key](ctx)
    group = is_group(chat)
    pids = ctx.pids
    if group:
        sections["interactions"] = interactions.analyze(ctx)
        pids = shown_ids(chat)
        sections = trim(sections, set(ctx.pids), set(pids))
    for key, derive in DERIVED_ANALYZERS.items():
        sections[key] = derive(sections, pids)
    names = {p.id: p.name for p in chat.participants}
    msgs = chat.messages
    first, last = (msgs[0].ts, msgs[-1].ts) if msgs else (None, None)
    meta = {
        "chat_id": chat.chat_id, "chat_name": chat.name, "chat_type": chat.chat_type,
        "kind": "group" if group else "pair",
        "participants": [{"id": pid, "name": names[pid]} for pid in pids],
        "participants_total": len(chat.participants),
        "message_count": len(msgs),
        "first_date": date_key(first) if first else None,
        "last_date": date_key(last) if last else None,
        "days_span": (last.date() - first.date()).days + 1 if first else 0,
        "source": chat.source,
        "unavailable": _unavailable(chat),
    }
    # Report keys follow spec §6.3 order regardless of execution order.
    order = [*BASE_ANALYZERS, *DERIVED_ANALYZERS, *(["interactions"] if group else [])]
    return {"schema": 1, "meta": meta, "sections": {k: sections[k] for k in order}}
