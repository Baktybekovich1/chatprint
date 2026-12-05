"""Section `affection`: per-message counts of love/miss/thanks/sorry/tender words."""
from engine.analyzers import per_pid
from engine.context import Context
from engine.lexicon import matches
from engine.timeutil import date_key

CATEGORIES = ("love", "miss", "thanks", "sorry", "tender")


def analyze(ctx: Context) -> dict:
    counts = {c: per_pid(ctx) for c in CATEGORIES}
    first_love = per_pid(ctx, None)
    for m in ctx.chat.messages:
        for cat in CATEGORIES:
            if any(matches(cat, w) for w in m.lemmas):
                counts[cat][m.author] += 1
                if cat == "love" and first_love[m.author] is None:
                    first_love[m.author] = date_key(m.ts)
    return {**counts, "first_love": first_love}
