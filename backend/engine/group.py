"""Group reports: who is shown, and trimming per-person data to the shown participants."""
from collections import Counter
from typing import Any

from engine.constants import GROUP_MIN_AUTHORS, GROUP_SHOWN_LIMIT
from engine.models import ParsedChat

SHOWN_LIMIT = GROUP_SHOWN_LIMIT


def is_group(chat: ParsedChat) -> bool:
    return len(chat.participants) >= GROUP_MIN_AUTHORS


def shown_ids(chat: ParsedChat) -> list[str]:
    """Most active authors first (ties keep first-appearance order), at most SHOWN_LIMIT."""
    counts = Counter(m.author for m in chat.messages)
    order = {p.id: i for i, p in enumerate(chat.participants)}
    ranked = sorted(order, key=lambda pid: (-counts[pid], order[pid]))
    return ranked[:SHOWN_LIMIT]


def trim(value: Any, all_ids: set[str], shown: set[str]) -> Any:
    """Drop hidden participants everywhere: dicts keyed by participant ids, list entries that
    reference a hidden participant (`origin`/`adopter`), and `by`/`returned_by` fields (-> None)."""
    if isinstance(value, dict):
        if value and set(value) <= all_ids:
            return {k: trim(v, all_ids, shown) for k, v in value.items() if k in shown}
        out = {k: trim(v, all_ids, shown) for k, v in value.items()}
        for key in ("by", "returned_by"):
            if out.get(key) in all_ids and out[key] not in shown:
                out[key] = None
        return out
    if isinstance(value, list):
        refs = ("origin", "adopter")
        return [trim(v, all_ids, shown) for v in value
                if not (isinstance(v, dict) and any(v.get(r) in all_ids - shown for r in refs))]
    return value
