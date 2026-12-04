"""Section `emoji`: total emoji count and top emoji per participant."""
from collections import Counter

from engine.analyzers import per_pid
from engine.context import Context
from engine.text import extract_emoji

TOP_N = 15


def analyze(ctx: Context) -> dict:
    counters = per_pid(ctx, Counter)
    for m in ctx.chat.messages:
        counters[m.author].update(extract_emoji(m.text))
    return {
        "total": {p: sum(c.values()) for p, c in counters.items()},
        "top": {p: [[e, n] for e, n in sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[:TOP_N]]
                for p, c in counters.items()},
    }
