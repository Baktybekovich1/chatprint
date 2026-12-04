"""Activity over time: heatmap, calendar, monthly, streaks, chronotype."""
from collections import Counter
from datetime import date, timedelta

from engine.analyzers import per_pid
from engine.context import Context
from engine.timeutil import date_key, month_key


def _chronotype(hours: list[int]) -> str:
    total = sum(hours)
    if total == 0:
        return "day"
    late = sum(hours[h] for h in (22, 23, 0, 1, 2, 3, 4))
    early = sum(hours[h] for h in range(5, 10))
    if late / total >= 0.25:
        return "owl"
    if early / total >= 0.20:
        return "lark"
    return "day"


def _streak(dates: list[str]) -> dict:
    best = {"days": 0, "start": None, "end": None}
    run_start = prev = None
    run = 0
    for d in sorted(dates):
        cur = date.fromisoformat(d)
        if prev is not None and cur - prev == timedelta(days=1):
            run += 1
        else:
            run, run_start = 1, d
        if run > best["days"]:  # strict: ties keep the earliest streak
            best = {"days": run, "start": run_start, "end": d}
        prev = cur
    return best


def analyze(ctx: Context) -> dict:
    heatmap = per_pid(ctx, lambda: [[0] * 24 for _ in range(7)])
    hours = per_pid(ctx, lambda: [0] * 24)
    calendar: Counter[str] = Counter()
    monthly: dict[str, dict[str, int]] = {}
    writers: dict[tuple[str, int], set[str]] = {}
    for m in ctx.chat.messages:
        p, ts = m.author, m.ts
        heatmap[p][ts.weekday()][ts.hour] += 1
        hours[p][ts.hour] += 1
        d = date_key(ts)
        calendar[d] += 1
        mk = month_key(ts)
        if mk not in monthly:
            monthly[mk] = per_pid(ctx, 0)
        monthly[mk][p] += 1
        writers.setdefault((d, ts.hour), set()).add(p)
    both = [0] * 24
    everyone = set(ctx.pids)
    for (_, h), ps in writers.items():
        if ps >= everyone:
            both[h] += 1
    # Earliest date wins ties.
    busiest = {"date": None, "count": 0}
    for d in sorted(calendar):
        if calendar[d] > busiest["count"]:
            busiest = {"date": d, "count": calendar[d]}
    return {
        "heatmap": heatmap,
        "calendar": dict(sorted(calendar.items())),
        "monthly": dict(sorted(monthly.items())),
        "busiest_day": busiest,
        "longest_streak": _streak(list(calendar)),
        "chronotype": {p: _chronotype(hours[p]) for p in ctx.pids},
        "both_active_by_hour": both,
    }
