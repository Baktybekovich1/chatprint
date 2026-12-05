"""Section `dynamics`: monthly balance and response speed, pauses, first message."""
from datetime import timedelta

from engine.analyzers import per_pid
from engine.constants import PAUSE_MIN_DAYS
from engine.context import Context
from engine.timeutil import date_key, median_int, month_key

MAX_PAUSES = 5


def analyze(ctx: Context) -> dict:
    msgs = ctx.chat.messages
    counts: dict[str, dict[str, int]] = {}
    for m in msgs:
        month = counts.setdefault(month_key(m.ts), per_pid(ctx))
        month[m.author] += 1
    balance = {mo: {p: round(c[p] / sum(c.values()), 4) for p in ctx.pids} for mo, c in counts.items()}

    by_month: dict[str, dict[str, list[int]]] = {mo: per_pid(ctx, list) for mo in counts}
    for p, items in ctx.responses.items():
        for seconds, idx in items:
            by_month[month_key(msgs[idx].ts)][p].append(seconds)
    response = {mo: {p: median_int(v[p]) for p in ctx.pids} for mo, v in by_month.items()}

    min_gap = timedelta(days=PAUSE_MIN_DAYS)
    gaps = [(b.ts - a.ts, a, b) for a, b in zip(msgs, msgs[1:]) if b.ts - a.ts >= min_gap]
    gaps.sort(key=lambda g: g[0], reverse=True)  # stable: earlier pause wins ties
    pauses = [{"start": date_key(a.ts), "end": date_key(b.ts), "days": (b.ts - a.ts).days,
               "returned_by": b.author} for _, a, b in gaps[:MAX_PAUSES]]

    first = {"date": date_key(msgs[0].ts), "by": msgs[0].author} if msgs else None
    return {"balance_monthly": balance, "response_monthly": response,
            "pauses": pauses, "first_message": first}
