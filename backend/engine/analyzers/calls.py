"""Section `calls`: who calls, outcomes, durations."""
from engine.analyzers import per_pid
from engine.context import Context
from engine.timeutil import date_key, month_key


def analyze(ctx: Context) -> dict:
    initiated = per_pid(ctx)
    outcomes = per_pid(ctx, lambda: {"completed": 0, "missed": 0, "busy": 0})
    monthly: dict[str, int] = {}
    done = []
    for c in ctx.chat.calls:
        if c.author not in initiated:
            continue
        initiated[c.author] += 1
        outcomes[c.author][c.outcome] += 1
        mk = month_key(c.ts)
        monthly[mk] = monthly.get(mk, 0) + 1
        if c.outcome == "completed":
            done.append(c)
    total = sum(c.duration for c in done)
    longest = None
    if done:
        top = max(done, key=lambda c: c.duration)  # first one wins on ties
        longest = {"seconds": top.duration, "date": date_key(top.ts), "by": top.author}
    return {"initiated": initiated, "outcomes": outcomes, "total_seconds": total,
            "avg_seconds": round(total / len(done), 1) if done else 0,
            "longest": longest, "monthly": dict(sorted(monthly.items()))}
