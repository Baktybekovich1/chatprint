# tests/engine/test_parser.py
import io, json, pytest
from engine import parse_export, ExportError
from tests.engine.factory import A, B, msg, call, export, chat

def test_basic_two_people():
    c = chat([msg(A, "2024-01-01T10:00:00", "привет"), msg(B, "2024-01-01T10:01:00", "салам")] * 5)
    assert c.chat_id == 42 and c.chat_type == "personal_chat"
    assert [p.id for p in c.participants] == [A, B]
    assert c.participants[1].name == "Aiperi"
    assert len(c.messages) == 10
    assert c.messages[0].lemmas == ("привет",)

def test_text_entities_list_and_links():
    m = msg(A, "2024-01-01T10:00:00", ["смотри ", {"type": "link", "text": "https://www.youtube.com/watch?v=1"}],
            text_entities=[{"type": "plain", "text": "смотри "},
                           {"type": "link", "text": "https://www.youtube.com/watch?v=1"}])
    c = chat([m] + [msg(B, "2024-01-01T10:01:00", "ок")] * 10)
    assert c.messages[0].text.startswith("смотри https://")
    assert c.messages[0].links == ("youtube.com",)

def test_media_mapping():
    ms = [msg(A, "2024-01-01T10:00:00", media_type="voice_message", duration_seconds=12),
          msg(A, "2024-01-01T10:00:01", media_type="video_message", duration_seconds=7),
          msg(A, "2024-01-01T10:00:02", media_type="sticker", sticker_emoji="😂"),
          msg(A, "2024-01-01T10:00:03", media_type="animation"),
          msg(A, "2024-01-01T10:00:04", photo="(File not included)"),
          msg(A, "2024-01-01T10:00:05", location_information={"latitude": 1, "longitude": 2}),
          msg(A, "2024-01-01T10:00:06", poll={"question": "?"})] + [msg(B, "2024-01-01T11:00:00", "ок")] * 5
    media = [m.media for m in chat(ms).messages[:7]]
    assert media == ["voice", "video_note", "sticker", "gif", "photo", "location", "poll"]
    assert chat(ms).messages[0].duration == 12

def test_calls_and_other_service_messages():
    ms = [msg(A, "2024-01-01T10:00:00", "a")] * 6 + [msg(B, "2024-01-01T10:05:00", "b")] * 6 + [
        call(A, "2024-01-01T12:00:00", 120, "hangup"),
        call(B, "2024-01-01T13:00:00", 0, "missed"),
        {"type": "service", "date": "2024-01-01T14:00:00", "actor": "Akai", "actor_id": A, "action": "pin_message"}]
    c = chat(ms)
    assert [(x.author, x.duration, x.outcome) for x in c.calls] == [(A, 120, "completed"), (B, 0, "missed")]
    assert len(c.messages) == 12

def test_deleted_account_and_reactions_and_edits():
    ms = [msg(A, "2024-01-01T10:00:00", "hi", edited="2024-01-01T10:01:00", reply_to_message_id=2,
              reactions=[{"type": "emoji", "emoji": "❤", "count": 1,
                          "recent": [{"from": "x", "from_id": B, "date": "2024-01-01T10:02:00"}]}])] + \
         [dict(msg(B, "2024-01-01T10:05:00", "yo"), **{"from": None})] * 10
    c = chat(ms)
    m0 = c.messages[0]
    assert m0.edited and m0.reply_to == 2 and m0.reactions[0].from_ids == (B,)
    assert c.participants[1].name == "Deleted Account"

@pytest.mark.parametrize("payload,code", [
    (b"not json", "not_json"),
    (json.dumps({"about": "x", "chats": {"list": []}}).encode(), "full_account_export"),
    (export([msg(A, "2024-01-01T10:00:00", "x")] * 20, chat_type="saved_messages"), "unsupported_chat_type"),
    (export([msg(A, "2024-01-01T10:00:00", "x")] * 20, chat_type="private_supergroup"), "group_not_supported_yet"),
    (export([msg(A, "2024-01-01T10:00:00", "x")] * 3), "empty_chat"),
])
def test_errors(payload, code):
    with pytest.raises(ExportError) as e:
        parse_export(io.BytesIO(payload))
    assert e.value.code == code

def test_three_authors_in_personal_chat_rejected():
    ms = [msg(A, "2024-01-01T10:00:00", "x")] * 5 + [msg(B, "2024-01-01T10:00:00", "y")] * 5 + \
         [dict(msg(A, "2024-01-01T10:00:00", "z"), from_id="user3", **{"from": "C"})]
    with pytest.raises(ExportError) as e:
        chat(ms)
    assert e.value.code == "group_not_supported_yet"


@pytest.mark.parametrize("patch", [
    {"date": None}, {"date": "not-a-date"}, {"date": 12}, {"id": None}, {"id": "abc"},
])
def test_malformed_message_fields_are_not_json(patch):
    bad = {**msg(A, "2024-01-01T10:00:00", "x"), **patch}
    payload = json.dumps({"name": "x", "type": "personal_chat", "id": 1,
                          "messages": [bad] + [msg(A, "2024-01-01T10:00:00", "x")] * 20}).encode()
    with pytest.raises(ExportError) as e:
        parse_export(io.BytesIO(payload))
    assert e.value.code == "not_json"


@pytest.mark.parametrize("drop", ["date", "id"])
def test_missing_message_fields_are_not_json(drop):
    bad = {k: v for k, v in msg(A, "2024-01-01T10:00:00", "x").items() if k != drop}
    payload = json.dumps({"name": "x", "type": "personal_chat", "id": 1,
                          "messages": [bad] + [msg(A, "2024-01-01T10:00:00", "x")] * 20}).encode()
    with pytest.raises(ExportError) as e:
        parse_export(io.BytesIO(payload))
    assert e.value.code == "not_json"


def test_non_int_reply_to_is_dropped():
    from engine import run_all
    msgs = [msg(A, "2024-01-01T10:00:00", "x", reply_to_message_id=[1, 2]),
            msg(B, "2024-01-01T10:01:00", "y", reply_to_message_id=True)] * 10
    c = chat(msgs)
    assert all(m.reply_to is None for m in c.messages)
    run_all(c)


def test_non_numeric_header_id_is_not_json():
    payload = export([msg(A, "2024-01-01T10:00:00", "x")] * 20, chat_id="abc")
    with pytest.raises(ExportError) as e:
        parse_export(io.BytesIO(payload))
    assert e.value.code == "not_json"
