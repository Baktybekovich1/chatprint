from engine.context import build_context
from engine.analyzers import volume, initiative, response
from tests.engine.factory import A, B, msg, chat, at

def ctx_of(ms): return build_context(chat(ms))

def test_volume():
    ms = [msg(A, at(i), "раз два три") for i in range(6)] + [msg(B, at(10 + i), "ок") for i in range(4)]
    v = volume.analyze(ctx_of(ms))
    assert v["messages"] == {A: 6, B: 4}
    assert v["words"] == {A: 18, B: 4}
    assert v["avg_words"] == {A: 3.0, B: 1.0}
    assert v["share"] == {A: 0.6, B: 0.4}

def test_initiative():
    s1 = [msg(A, at(0)), msg(B, at(1)), msg(B, at(30))]           # B double-texts after 29 min
    s2 = [msg(B, at(1000)), msg(A, at(1001))] + [msg(A, at(1002 + i)) for i in range(5)]
    r = initiative.analyze(ctx_of(s1 + s2))
    assert r["sessions_total"] == 2
    assert r["started"] == {A: 1, B: 1}
    assert r["ended"] == {A: 1, B: 1}
    assert r["double_texts"] == {A: 0, B: 1}

def test_response_stats_and_nulls():
    ms = [msg(A, at(0)), msg(B, at(2)), msg(A, at(3)), msg(B, at(43))] + [msg(B, at(100 + i)) for i in range(6)]
    r = response.analyze(ctx_of(ms))
    assert r["count"] == {A: 1, B: 2}
    assert r["median_sec"][B] == 1260          # median of [120, 2400]
    assert r["buckets"][B]["1to5m"] == 1 and r["buckets"][B]["30mto2h"] == 1
    assert len(r["by_hour"][A]) == 24 and r["by_hour"][A][10] == 60
    assert r["longest_ignore"][B]["seconds"] == 2400

def test_response_when_one_never_replies():
    ms = [msg(A, at(i)) for i in range(12)]
    r = response.analyze(ctx_of(ms + [msg(B, at(20))]))
    assert r["median_sec"][B] == 540 and r["median_sec"][A] is None
    assert r["longest_ignore"][A] is None
