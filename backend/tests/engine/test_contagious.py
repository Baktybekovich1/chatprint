from engine.context import build_context
from engine.analyzers import contagious
from tests.engine.factory import A, B, msg, chat, at

def ctx_of(ms): return build_context(chat(ms))

def test_word_spreads_from_b_to_a():
    ms = [msg(B, f"2024-01-0{d}T10:00:00", "кароч") for d in range(1, 5)] + \
         [msg(A, f"2024-01-{d:02d}T11:00:00", "кароч") for d in range(15, 21)] + \
         [msg(A, "2024-01-02T09:00:00", "привет")] * 3
    r = contagious.analyze(ctx_of(ms))
    assert r[0] == {"word": "кароч", "origin": B, "adopter": A,
                    "origin_first": "2024-01-01", "adopter_first": "2024-01-15",
                    "origin_uses_before": 4, "adopter_uses": 6}

def test_not_contagious_if_too_soon_or_rare():
    ms = [msg(B, "2024-01-01T10:00:00", "жесть")] * 3 + [msg(A, "2024-01-03T10:00:00", "жесть")] * 6 + \
         [msg(B, "2024-01-01T10:00:00", "имба")] * 3 + [msg(A, "2024-02-01T10:00:00", "имба")] * 4
    assert contagious.analyze(ctx_of(ms)) == []
