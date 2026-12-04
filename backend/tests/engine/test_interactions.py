from engine.analyzers import calls, media, reactions, replies
from engine.context import build_context
from tests.engine.factory import A, B, at, call, chat, msg


def ctx_of(ms):
    return build_context(chat(ms))


def test_media():
    ms = [msg(A, at(0), media_type="voice_message", duration_seconds=10),
          msg(A, at(1), media_type="voice_message", duration_seconds=5),
          msg(B, at(2), media_type="sticker", sticker_emoji="🐱"),
          msg(B, at(3), "https://youtu.be/x", text_entities=[{"type": "link", "text": "https://youtu.be/x"}]),
          msg(B, at(4), "fwd", forwarded_from="Новости")] + [msg(A, at(10 + i), "ок") for i in range(6)]
    m = media.analyze(ctx_of(ms))
    assert m["voice"][A] == {"count": 2, "seconds": 15}
    assert m["top_stickers"][B] == [["🐱", 1]]
    assert m["link_domains"][B] == [["youtu.be", 1]]
    assert m["forwarded_sources"][B] == [["Новости", 1]]
    assert m["links"] == {A: 0, B: 1} and m["forwarded"] == {A: 0, B: 1}
    assert m["stickers"] == {A: 0, B: 1}


def test_calls():
    ms = [msg(A, at(i)) for i in range(6)] + [msg(B, at(10 + i)) for i in range(6)] + [
        call(A, "2024-01-01T12:00:00", 600), call(A, "2024-01-02T12:00:00", 60),
        call(B, "2024-02-01T12:00:00", 0, "missed"), call(B, "2024-02-02T12:00:00", 0, "busy")]
    c = calls.analyze(ctx_of(ms))
    assert c["initiated"] == {A: 2, B: 2}
    assert c["outcomes"][B] == {"completed": 0, "missed": 1, "busy": 1}
    assert c["total_seconds"] == 660 and c["avg_seconds"] == 330.0
    assert c["longest"] == {"seconds": 600, "date": "2024-01-01", "by": A}
    assert c["monthly"] == {"2024-01": 2, "2024-02": 2}


def test_calls_empty():
    c = calls.analyze(ctx_of([msg(A, at(i)) for i in range(12)]))
    assert c["total_seconds"] == 0 and c["avg_seconds"] == 0 and c["longest"] is None


def test_reactions_and_replies():
    r = lambda pid: [{"type": "emoji", "emoji": "❤", "count": 1, "recent": [{"from": "x", "from_id": pid}]}]
    ms = [msg(A, at(0), "a", reactions=r(B)), msg(B, at(1), "b", reply_to_message_id=1),
          msg(A, at(2), "c", reply_to_message_id=2), msg(B, at(3), "d", reply_to_message_id=3)] + \
         [msg(A, at(10 + i), "ок") for i in range(6)]
    re_ = reactions.analyze(ctx_of(ms))
    assert re_["given"] == {A: 0, B: 1} and re_["received"] == {A: 1, B: 0}
    assert re_["top"][B] == [["❤", 1]] and re_["top"][A] == []
    rp = replies.analyze(ctx_of(ms))
    assert rp["made"] == {A: 1, B: 2} and rp["received"] == {A: 2, B: 1}
    assert rp["longest_thread"] == {"length": 4, "date": "2024-01-01"}


def test_replies_none():
    rp = replies.analyze(ctx_of([msg(A, at(i)) for i in range(12)]))
    assert rp["longest_thread"] is None


def test_long_reply_chain_is_fast():
    import time
    n = 5000
    ms = [msg(A if i % 2 else B, at(i), "x", **({"reply_to_message_id": i} if i else {}))
          for i in range(n)]
    ctx = ctx_of(ms)
    t = time.perf_counter()
    rp = replies.analyze(ctx)
    assert time.perf_counter() - t < 2
    assert rp["longest_thread"] == {"length": n, "date": "2024-01-01"}


def test_reply_to_later_message_starts_new_chain():
    # message 1 replies to the later message 2 (and 2 to 1): cycle, no crash
    ms = [msg(A, at(0), "x", reply_to_message_id=2), msg(B, at(1), "x", reply_to_message_id=1)]
    ms += [msg(A, at(10 + i)) for i in range(10)]
    rp = replies.analyze(ctx_of(ms))
    assert rp["longest_thread"] == {"length": 2, "date": "2024-01-01"}
