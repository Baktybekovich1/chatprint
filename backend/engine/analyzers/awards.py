"""Section `awards`: ten superlatives derived from the other sections."""
from engine.constants import MIN_RESPONSES_FOR_AWARD


def _winner(values: dict, *, lowest: bool = False) -> tuple[str | None, int | float | None]:
    """Unique best participant by value; a tie or all-zero (max mode) gives (None, None)."""
    if not values:
        return None, None
    best = min(values.values()) if lowest else max(values.values())
    if not lowest and best <= 0:
        return None, None
    top = [p for p, v in values.items() if v == best]
    return (top[0], best) if len(top) == 1 else (None, None)


def derive(sections: dict, pids: list[str]) -> list[dict]:
    s = sections
    resp = s["response"]
    speed = {p: resp["median_sec"][p] for p in pids
             if resp["count"][p] >= MIN_RESPONSES_FOR_AWARD and resp["median_sec"][p] is not None}
    candidates = [
        ("chatterbox", _winner(s["volume"]["messages"])),
        ("initiator", _winner(s["initiative"]["started"])),
        ("speedrunner", _winner(speed, lowest=True)),
        ("night_owl", _winner(s["night"]["messages"])),
        ("voice_king", _winner({p: s["media"]["voice"][p]["count"] for p in pids})),
        ("reply_master", _winner(s["replies"]["made"])),
        ("emoji_lord", _winner(s["emoji"]["total"])),
        ("laugh_maker", _winner(s["laughter"]["made_laugh"])),
        ("sweetheart", _winner({p: s["affection"]["love"][p] + s["affection"]["tender"][p]
                                for p in pids})),
        ("caller", _winner(s["calls"]["initiated"])),
    ]
    return [{"key": k, "winner": w, "value": v} for k, (w, v) in candidates]
