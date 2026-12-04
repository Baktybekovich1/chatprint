from engine.context import build_context
from engine.analyzers import emoji_, laughter, affection, style
from tests.engine.factory import A, B, msg, chat, at

def ctx_of(ms): return build_context(chat(ms))

def test_emoji_section():
    ms = [msg(A, at(i), "😂😂 ок") for i in range(5)] + [msg(B, at(10 + i), "❤️") for i in range(5)]
    e = emoji_.analyze(ctx_of(ms))
    assert e["total"] == {A: 10, B: 5} and e["top"][A] == [["😂", 10]]

def test_laughter_made_laugh():
    ms = [msg(A, at(0), "смешная шутка"), msg(B, at(2), "ахахах"),
          msg(A, at(20), "ещё"), msg(B, at(40), "хаха")] + [msg(A, at(100 + i), "ок") for i in range(6)]
    l = laughter.analyze(ctx_of(ms))
    assert l["laughs"] == {A: 0, B: 2}
    assert l["made_laugh"] == {A: 1, B: 0}            # second laugh is 20 min later: outside window

def test_affection():
    ms = [msg(A, "2024-01-05T10:00:00", "люблю тебя зай"), msg(B, "2024-01-06T10:00:00", "рахмат, сагындым"),
          msg(B, "2024-01-07T10:00:00", "извини")] + [msg(A, at(i), "ок") for i in range(8)]
    f = affection.analyze(ctx_of(ms))
    assert f["love"] == {A: 1, B: 0} and f["tender"][A] == 1
    assert f["thanks"][B] == 1 and f["miss"][B] == 1 and f["sorry"][B] == 1
    assert f["first_love"] == {A: "2024-01-05", B: None}

def test_style():
    ms = [msg(A, at(0), "ПРИВЕТ"), msg(A, at(1), "ну!!"), msg(A, at(2), "ну..."),
          msg(A, at(3), "ок)"), msg(A, at(4), "x", edited="2024-01-01T10:05:00")] + \
         [msg(B, at(10 + i), "ок") for i in range(6)]
    s = style.analyze(ctx_of(ms))
    assert {k: s[k][A] for k in ["caps", "exclaim", "ellipsis", "brackets", "edited"]} == \
           {"caps": 1, "exclaim": 1, "ellipsis": 1, "brackets": 1, "edited": 1}
