"""Section `contagious`: words that spread from one participant to another."""
from bisect import bisect_left
from collections import defaultdict
from datetime import datetime

from engine.analyzers import words
from engine.constants import (
    CONTAGION_GROUP_MIN_PRIOR_MESSAGES, CONTAGION_MIN_ADOPTER_USES, CONTAGION_MIN_DAYS,
    CONTAGION_MIN_ORIGIN_USES, GROUP_MIN_AUTHORS)
from engine.context import Context
from engine.text import is_stop
from engine.timeutil import date_key

MAX_ENTRIES = 20


def _messages_before(ctx: Context) -> dict[str, list[datetime]]:
    """Per author, the timestamps of their messages (sorted), to count messages before a moment."""
    out: dict[str, list[datetime]] = defaultdict(list)
    for m in ctx.chat.messages:
        out[m.author].append(m.ts)
    return out


def analyze(ctx: Context) -> list[dict]:
    totals = words.counters(ctx)
    # In a group a quiet member meets common words late; demand that the adopter had been
    # writing for a while without the word, and keep one adopter per word.
    group = len(ctx.pids) >= GROUP_MIN_AUTHORS
    written = _messages_before(ctx) if group else {}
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
            if group and bisect_left(written[adopter], a_first) < CONTAGION_GROUP_MIN_PRIOR_MESSAGES:
                continue
            out.append({"word": w, "origin": origin, "adopter": adopter,
                        "origin_first": date_key(o_first), "adopter_first": date_key(a_first),
                        "origin_uses_before": before, "adopter_uses": totals[adopter][w]})
    out.sort(key=lambda r: (-r["adopter_uses"], r["word"]))
    if group:
        seen: set[str] = set()
        out = [r for r in out if not (r["word"] in seen or seen.add(r["word"]))]
    return out[:MAX_ENTRIES]
