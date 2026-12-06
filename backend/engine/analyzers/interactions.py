"""Section `interactions` (groups only): who replies to whom and who reacts to whom."""
from collections import defaultdict

from engine.context import Context


def _plain(d: dict) -> dict:
    return {a: dict(b) for a, b in d.items()}


def analyze(ctx: Context) -> dict:
    by_id = {m.id: m for m in ctx.chat.messages}
    known = set(ctx.pids)  # reactions may come from members who never wrote
    replies: dict = defaultdict(lambda: defaultdict(int))
    reactions: dict = defaultdict(lambda: defaultdict(int))
    for m in ctx.chat.messages:
        target = by_id.get(m.reply_to) if m.reply_to is not None else None
        if target is not None and target.author != m.author:
            replies[m.author][target.author] += 1
        for r in m.reactions:
            for giver in r.from_ids:
                if giver != m.author and giver in known:
                    reactions[giver][m.author] += 1
    return {"replies": _plain(replies), "reactions": _plain(reactions)}
