"""Section `words`: top/unique words, vocabulary, phrases, questions, profanity."""
from collections import Counter

from engine.analyzers import per_pid
from engine.context import Context
from engine.lexicon import matches
from engine.text import is_stop
from engine.timeutil import month_key

TOP_N, UNIQUE_N, PHRASES_N = 50, 20, 20
MIN_UNIQUE, MIN_PHRASE = 3, 3


def _ranked(counter: Counter, limit: int, min_count: int = 1) -> list[list]:
    items = [[w, n] for w, n in counter.items() if n >= min_count]
    items.sort(key=lambda x: (-x[1], x[0]))
    return items[:limit]


def counters(ctx: Context) -> dict[str, Counter]:
    """Non-stopword lemma counts per participant."""
    out = per_pid(ctx, Counter)
    for m in ctx.chat.messages:
        out[m.author].update(w for w in m.lemmas if not is_stop(w))
    return out


def _phrase_counters(ctx: Context) -> dict[str, Counter]:
    out = per_pid(ctx, Counter)
    for m in ctx.chat.messages:
        lem = m.lemmas
        for n in (2, 3):
            for i in range(len(lem) - n + 1):
                gram = lem[i:i + n]
                if not all(is_stop(w) for w in gram):
                    out[m.author][" ".join(gram)] += 1
    return out


def analyze(ctx: Context) -> dict:
    cnt = counters(ctx)
    top = {p: _ranked(cnt[p], TOP_N) for p in ctx.pids}
    unique = {}
    for p in ctx.pids:
        others = set()
        for q in ctx.pids:
            if q != p:
                others.update(cnt[q])
        unique[p] = _ranked(Counter({w: n for w, n in cnt[p].items() if w not in others}),
                            UNIQUE_N, MIN_UNIQUE)
    phr = _phrase_counters(ctx)
    questions, profanity = per_pid(ctx), per_pid(ctx)
    for m in ctx.chat.messages:
        if "?" in m.text:
            questions[m.author] += 1
        if any(matches("profanity", w) for w in m.lemmas):
            profanity[m.author] += 1
    # Monthly usage for every word in any participant's top list, zeros included.
    months = sorted({month_key(m.ts) for m in ctx.chat.messages})
    tracked = {w for p in ctx.pids for w, _ in top[p]}
    monthly = {w: {mo: per_pid(ctx) for mo in months} for w in sorted(tracked)}
    for m in ctx.chat.messages:
        mo = month_key(m.ts)
        for w in m.lemmas:
            if w in monthly:
                monthly[w][mo][m.author] += 1
    return {
        "top": top,
        "unique": unique,
        "vocabulary": {p: len(cnt[p]) for p in ctx.pids},
        "phrases": {p: _ranked(phr[p], PHRASES_N, MIN_PHRASE) for p in ctx.pids},
        "questions": questions,
        "profanity": profanity,
        "monthly_top": monthly,
    }
