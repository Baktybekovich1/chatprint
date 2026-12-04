"""Section `initiative`: who starts/ends conversations, double texts."""
from engine.analyzers import per_pid
from engine.constants import DOUBLE_TEXT_GAP
from engine.context import Context


def analyze(ctx: Context) -> dict:
    msgs = ctx.chat.messages
    started, ended, doubles = per_pid(ctx), per_pid(ctx), per_pid(ctx)
    for s in ctx.sessions:
        started[msgs[s.start].author] += 1
        ended[msgs[s.end].author] += 1
        # Only inside a session: a new session is "started", not a double text.
        for i in range(s.start + 1, s.end + 1):
            if msgs[i].author == msgs[i - 1].author and msgs[i].ts - msgs[i - 1].ts >= DOUBLE_TEXT_GAP:
                doubles[msgs[i].author] += 1
    return {"sessions_total": len(ctx.sessions), "started": started, "ended": ended,
            "double_texts": doubles}
