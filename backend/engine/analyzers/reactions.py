"""Section `reactions`: reactions given and received."""
from collections import Counter

from engine.analyzers import per_pid
from engine.context import Context


def analyze(ctx: Context) -> dict:
    given, received = per_pid(ctx), per_pid(ctx)
    emojis = per_pid(ctx, Counter)
    for m in ctx.chat.messages:
        for r in m.reactions:
            if m.author in received:
                received[m.author] += r.count
            for pid in r.from_ids:
                if pid in given:
                    given[pid] += 1
                    emojis[pid][r.emoji] += 1
    top = {p: [[e, n] for e, n in sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[:5]]
           for p, c in emojis.items()}
    return {"given": given, "received": received, "top": top}
