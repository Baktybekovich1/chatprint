"""Night messages and who closes / opens the day."""
from engine.analyzers import per_pid
from engine.constants import NIGHT_HOURS
from engine.context import Context
from engine.timeutil import day_key


def analyze(ctx: Context) -> dict:
    messages = per_pid(ctx, 0)
    first: dict[str, str] = {}  # day_key -> author of first message
    last: dict[str, str] = {}   # day_key -> author of last message
    for m in ctx.chat.messages:  # messages are chronological
        if m.ts.hour in NIGHT_HOURS:
            messages[m.author] += 1
        k = day_key(m.ts)
        first.setdefault(k, m.author)
        last[k] = m.author
    first_in_morning = per_pid(ctx, 0)
    last_before_sleep = per_pid(ctx, 0)
    for a in first.values():
        first_in_morning[a] += 1
    for a in last.values():
        last_before_sleep[a] += 1
    return {"messages": messages, "last_before_sleep": last_before_sleep,
            "first_in_morning": first_in_morning}
