"""Section `volume`: messages, words, chars per participant."""
from engine.analyzers import per_pid
from engine.context import Context
from engine.text import tokenize


def analyze(ctx: Context) -> dict:
    messages, words, chars = per_pid(ctx), per_pid(ctx), per_pid(ctx)
    for m in ctx.chat.messages:
        messages[m.author] += 1
        words[m.author] += len(tokenize(m.text))
        chars[m.author] += len(m.text)
    total = sum(messages.values())
    return {
        "messages": messages,
        "words": words,
        "chars": chars,
        "avg_words": {p: round(words[p] / messages[p], 2) if messages[p] else 0.0 for p in ctx.pids},
        "share": {p: round(messages[p] / total, 4) if total else 0.0 for p in ctx.pids},
    }
