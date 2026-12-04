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
    for m in msgs:
        # Walk up to the root (cycle-safe), then score the chain.
        chain, cur, seen = 0, m, set()
        while cur.id not in seen:
            seen.add(cur.id)
            chain += 1
            nxt = by_id.get(cur.reply_to) if cur.reply_to is not None else None
            if nxt is None:
                break
            cur = nxt
        if chain > best_len:
            best_len, best_root = chain, cur
    longest = None
    if best_len > 1:
        longest = {"length": best_len, "date": date_key(best_root.ts)}
    return {"made": made, "received": received, "longest_thread": longest}
