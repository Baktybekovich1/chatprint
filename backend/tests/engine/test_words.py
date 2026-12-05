from engine.context import build_context
from engine.analyzers import words
from tests.engine.factory import A, B, msg, chat, at

def ctx_of(ms): return build_context(chat(ms))

def test_top_unique_vocab():
    ms = [msg(A, at(i), "пицца пицца и кот") for i in range(5)] + \
         [msg(B, at(10 + i), "кот бежит") for i in range(5)]
    w = words.analyze(ctx_of(ms))
    assert w["top"][A][0] == ["пицца", 10]
    assert ["и", 5] not in w["top"][A]                 # stopword excluded
    assert w["unique"][A] == [["пицца", 10]]
    assert w["unique"][B] == [["бежать", 5]]
    assert w["vocabulary"] == {A: 2, B: 2}

def test_phrases_questions_profanity_monthly():
    ms = [msg(A, f"2024-01-0{i}T10:00:00", "доброе утро?") for i in range(1, 5)] + \
         [msg(B, f"2024-02-0{i}T10:00:00", "блин ок") for i in range(1, 7)]
    w = words.analyze(ctx_of(ms))
    assert w["phrases"][A][0] == ["добрый утро", 4]
    assert w["questions"] == {A: 4, B: 0}
    assert "утро" in w["monthly_top"] and w["monthly_top"]["утро"]["2024-01"] == {A: 4, B: 0}
