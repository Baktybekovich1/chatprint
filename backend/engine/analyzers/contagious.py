"""Section `contagious`: words that spread from one participant to another."""
from collections import defaultdict
from datetime import datetime

from engine.analyzers import words
from engine.constants import (
    CONTAGION_MIN_ADOPTER_USES, CONTAGION_MIN_DAYS, CONTAGION_MIN_ORIGIN_USES)
from engine.context import Context
from engine.text import is_stop
from engine.timeutil import date_key

MAX_ENTRIES = 20


def analyze(ctx: Context) -> list[dict]:
    totals = words.counters(ctx)
    # word -> pid -> timestamps of each use (chat messages are sorted by time)
    uses: dict[str, dict[str, list[datetime]]] = defaultdict(lambda: defaultdict(list))
    for m in ctx.chat.messages:
        for w in m.lemmas:
            if not is_stop(w):
                uses[w][m.author].append(m.ts)
    out = []
    for w, by_pid in uses.items():
        if len(by_pid) < 2:
            continue
        origin = min(by_pid, key=lambda p: by_pid[p][0])
        o_first = by_pid[origin][0]
        for adopter, a_times in by_pid.items():
            if adopter == origin or totals[adopter][w] < CONTAGION_MIN_ADOPTER_USES:
                continue
            a_first = a_times[0]
            if (a_first.date() - o_first.date()).days < CONTAGION_MIN_DAYS:
                continue
            before = sum(1 for t in by_pid[origin] if t < a_first)
            if before < CONTAGION_MIN_ORIGIN_USES:
                continue
            out.append({"word": w, "origin": origin, "adopter": adopter,
                        "origin_first": date_key(o_first), "adopter_first": date_key(a_first),
                        "origin_uses_before": before, "adopter_uses": totals[adopter][w]})
    out.sort(key=lambda r: (-r["adopter_uses"], r["word"]))
    return out[:MAX_ENTRIES]
