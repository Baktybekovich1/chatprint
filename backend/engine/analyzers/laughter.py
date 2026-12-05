"""Section `laughter`: laughs written and laughs provoked."""
from engine.analyzers import per_pid
from engine.constants import LAUGH_WINDOW
from engine.context import Context
from engine.text import is_laugh


def analyze(ctx: Context) -> dict:
    laughs, made = per_pid(ctx), per_pid(ctx)
    msgs = ctx.chat.messages
    laugh_flags = [is_laugh(m.text) for m in msgs]
    for i, m in enumerate(msgs):
        if laugh_flags[i]:
            laughs[m.author] += 1
        # A laugh by someone else right after message i (within the window) credits i's author.
        if i + 1 < len(msgs) and laugh_flags[i + 1]:
            nxt = msgs[i + 1]
            if nxt.author != m.author and nxt.ts - m.ts <= LAUGH_WINDOW:
                made[m.author] += 1
    return {"laughs": laughs, "made_laugh": made}
