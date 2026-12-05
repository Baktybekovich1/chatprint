"""Section `radar`: six axes, each a participant's share of the axis total (0..100)."""

AXES = ["activity", "initiative", "speed", "emotion", "media", "night"]


def derive(sections: dict, pids: list[str]) -> dict:
    s = sections
    median = s["response"]["median_sec"]
    raw = {
        "activity": {p: s["volume"]["messages"][p] for p in pids},
        "initiative": {p: s["initiative"]["started"][p] for p in pids},
        "speed": {p: (1 / max(median[p], 1) if median[p] is not None else 0) for p in pids},
        "emotion": {p: s["emoji"]["total"][p] + s["laughter"]["laughs"][p]
                    + s["affection"]["love"][p] + s["affection"]["tender"][p] for p in pids},
        "media": {p: s["media"]["voice"][p]["count"] + s["media"]["video_notes"][p]["count"]
                  + s["media"]["photos"][p] + s["media"]["stickers"][p] for p in pids},
        "night": {p: s["night"]["messages"][p] for p in pids},
    }
    values: dict[str, list[int]] = {p: [] for p in pids}
    for axis in AXES:
        total = sum(raw[axis].values())
        for p in pids:
            share = raw[axis][p] / total if total else 1 / len(pids)
            values[p].append(round(share * 100))
    return {"axes": AXES, "values": values}
