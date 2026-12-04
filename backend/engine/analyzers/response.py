"""Section `response`: reply-time statistics."""
from engine.analyzers import per_pid
from engine.context import Context
from engine.timeutil import date_key, median_int, percentile_int

BUCKETS = (("lt1m", 60), ("1to5m", 300), ("5to30m", 1800), ("30mto2h", 7200), ("gt2h", None))


def _bucket(sec: int) -> str:
    for name, limit in BUCKETS:
        if limit is None or sec < limit:
            return name
    raise AssertionError  # unreachable


def _longest_ignore(ctx: Context) -> dict:
    """Max gap from the first message of someone else (after p's previous message) to p's next one."""
    best = per_pid(ctx, None)
    pending = per_pid(ctx, None)  # p -> first foreign message awaiting p's reply
    for m in ctx.chat.messages:
        first = pending[m.author]
        if first is not None:
            sec = int((m.ts - first.ts).total_seconds())
            if best[m.author] is None or sec > best[m.author]["seconds"]:
                best[m.author] = {"seconds": sec, "date": date_key(first.ts)}
            pending[m.author] = None
        for q in ctx.pids:
            if q != m.author and pending[q] is None:
                pending[q] = m
    return best


def analyze(ctx: Context) -> dict:
    msgs = ctx.chat.messages
    out = {k: {} for k in ("median_sec", "p90_sec", "count", "buckets", "by_hour")}
    for p in ctx.pids:
        resp = ctx.responses[p]
        values = [s for s, _ in resp]
        out["median_sec"][p] = median_int(values)
        out["p90_sec"][p] = percentile_int(values, 90)
        out["count"][p] = len(resp)
        buckets = {name: 0 for name, _ in BUCKETS}
        hours: list[list[int]] = [[] for _ in range(24)]
        for s, idx in resp:
            buckets[_bucket(s)] += 1
            hours[msgs[idx].ts.hour].append(s)
        out["buckets"][p] = buckets
        out["by_hour"][p] = [median_int(h) for h in hours]
    out["longest_ignore"] = _longest_ignore(ctx)
    return out
