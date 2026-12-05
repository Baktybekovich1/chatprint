"""Section `records`: longest session, longest message, peak hour."""
from collections import Counter

from engine.analyzers import per_pid
from engine.context import Context
from engine.text import tokenize
from engine.timeutil import date_key, iso


def analyze(ctx: Context) -> dict:
    msgs = ctx.chat.messages

    longest_session = None
    best = None
    for s in ctx.sessions:
        if best is None or s.end - s.start + 1 > best.end - best.start + 1:  # strict: earliest wins ties
            best = s
    if best is not None:
        a, b = msgs[best.start], msgs[best.end]
        longest_session = {"start": iso(a.ts), "end": iso(b.ts), "messages": best.end - best.start + 1,
                           "minutes": int((b.ts - a.ts).total_seconds() // 60)}

    longest_message = per_pid(ctx, None)
    for m in msgs:
        words = len(tokenize(m.text))
        cur = longest_message[m.author]
        if cur is None or words > cur["words"]:
            longest_message[m.author] = {"words": words, "date": date_key(m.ts)}

    hours = Counter(m.ts.replace(minute=0, second=0, microsecond=0) for m in msgs)
    peak = None
    if hours:
        # Max count; earliest hour wins ties.
        hour, count = min(hours.items(), key=lambda kv: (-kv[1], kv[0]))
        peak = {"hour_start": iso(hour), "count": count}

    return {"longest_session": longest_session, "longest_message": longest_message, "peak_hour": peak}
