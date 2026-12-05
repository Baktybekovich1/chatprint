"""Section `replies`: reply counts and the longest reply chain."""
from engine.analyzers import per_pid
from engine.context import Context
from engine.timeutil import date_key


def analyze(ctx: Context) -> dict:
    msgs = ctx.chat.messages
    by_id = {m.id: m for m in msgs}
    made, received = per_pid(ctx), per_pid(ctx)
    best_len, best_root = 0, None
    for m in msgs:
        if m.reply_to is None:
            continue
        if m.author in made:
            made[m.author] += 1
        target = by_id.get(m.reply_to)
        if target is not None and target.author in received:
            received[target.author] += 1
    # One pass in chat order: a reply extends its parent's chain only when the
    # parent was already seen (a reply to a later/unknown id starts a new chain,
    # which also makes cycles harmless).
    depth: dict[int, int] = {}
    root: dict[int, object] = {}
    for m in msgs:
        parent = m.reply_to
        if parent is not None and parent in depth and parent != m.id:
            depth[m.id] = depth[parent] + 1
            root[m.id] = root[parent]
        else:
            depth[m.id] = 1
            root[m.id] = m
        if depth[m.id] > best_len:
            best_len, best_root = depth[m.id], root[m.id]
    longest = None
    if best_len > 1:
        longest = {"length": best_len, "date": date_key(best_root.ts)}
    return {"made": made, "received": received, "longest_thread": longest}
