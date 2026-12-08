import io
import zipfile

import pytest

from engine import ExportError, parse_export, run_all
from engine.importers import whatsapp_locale  # noqa: F401


def parse(text: str | bytes):
    data = text.encode("utf-8") if isinstance(text, str) else text
    return parse_export(io.BytesIO(data))


def android_ru(n=6):
    lines = ["12.03.2024, 21:05 - Сообщения и звонки защищены сквозным шифрованием."]
    for i in range(n):
        lines.append(f"{12 + i}.03.2024, 21:{10 + i} - Айпери: привет {i}")
        lines.append(f"{12 + i}.03.2024, 21:{20 + i} - Акай: салам")
    return lines


def test_android_ru_24h():
    lines = android_ru()
    lines.insert(2, "13.03.2024, 08:00 - Акай: <Без медиафайлов>")
    c = parse("﻿" + "\n".join(lines))
    assert c.source == "whatsapp" and c.chat_type == "whatsapp"
    assert [p.id for p in c.participants] == ["wa:Айпери", "wa:Акай"]
    assert len(c.messages) == 13
    assert c.messages[0].ts.isoformat() == "2024-03-12T21:10:00"
    assert 0 < c.chat_id < 2**62
    assert c.name == "Айпери & Акай"
    assert any(m.media == "file" for m in c.messages)


def test_ios_en_12h_with_marks():
    nb = " "
    lines = []
    for i in range(6):
        lines.append(f"‎[3/{14 + i}/24, 9:05:11{nb}PM] Bob: hi there {i}")
        lines.append(f"[3/{14 + i}/24, 12:01:00{nb}AM] ‎Alice: ok see https://www.youtube.com/watch?v=1.")
    c = parse("\n".join(lines))
    assert c.messages[0].ts.isoformat() == "2024-03-14T00:01:00"  # 12:01 AM
    assert c.messages[1].ts.hour == 21
    assert c.messages[0].links == ("youtube.com",)
    assert {p.name for p in c.participants} == {"Bob", "Alice"}


def test_month_first_detected_over_file():
    lines = ["03/04/2024, 10:00 - A: x", "03/05/2024, 10:00 - B: y"] * 3
    lines.append("03/25/2024, 10:00 - A: z")
    c = parse("\n".join(lines * 2))
    assert c.messages[0].ts.month == 3 and c.messages[0].ts.day == 4


def test_day_first_default_when_ambiguous():
    lines = ["03/04/24, 10:00 - A: x", "05/06/24, 10:00 - B: y"] * 6
    assert parse("\n".join(lines)).messages[0].ts.month == 4


def test_multiline_system_and_markers():
    lines = android_ru()
    lines.insert(1, "12.03.2024, 21:06 - Айпери: первая строка\nвторая строка\n\nтретья")
    lines.insert(1, "12.03.2024, 21:05 - Айпери изменил(а) тему")
    lines.append("19.03.2024, 10:00 - Акай: правка <Это сообщение было изменено>")
    lines.append("19.03.2024, 10:01 - Акай: Это сообщение удалено")
    lines.append("19.03.2024, 10:02 - Айпери: Пропущенный аудиозвонок")
    c = parse("\n".join(lines))
    multi = next(m for m in c.messages if m.text.startswith("первая"))
    assert multi.text == "первая строка\nвторая строка\n\nтретья"
    edited = next(m for m in c.messages if m.edited)
    assert edited.text == "правка"
    assert not any("удалено" in m.text for m in c.messages)
    assert [(k.author, k.outcome) for k in c.calls] == [("wa:Айпери", "missed")]
    assert len(c.messages) == 14


def test_media_placeholders_ios():
    base = [f"[14.03.2024, 10:0{i}:00] Bob: text" for i in range(6)]
    media = ["[14.03.2024, 11:00:00] Bob: image omitted", "[14.03.2024, 11:01:00] Bob: sticker omitted",
             "[14.03.2024, 11:02:00] Bob: <attached: 00000012-PHOTO-2024.jpg>",
             "[14.03.2024, 11:03:00] Bob: <attached: 00000013-VIDEO-2024.mp4>"]
    c = parse("\n".join(base + media))
    assert [m.media for m in c.messages[-4:]] == ["photo", "sticker", "photo", "video"]
    assert c.messages[-1].text == ""


def test_zip_input_prefers_chat_txt():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("other.txt", "junk")
        z.writestr("_chat.txt", "\n".join(android_ru()))
    assert len(parse(buf.getvalue()).messages) == 12


def test_zip_without_txt_and_too_large(monkeypatch):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("pic.jpg", "x")
    with pytest.raises(ExportError) as e:
        parse(buf.getvalue())
    assert e.value.code == "zip_no_chat"
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("_chat.txt", "x" * 100)
    monkeypatch.setattr("engine.importers.MAX_UPLOAD_BYTES", 50)
    with pytest.raises(ExportError) as e:
        parse(buf.getvalue())
    assert e.value.code == "too_large"


def test_group_report_and_meta():
    lines = []
    for i in range(5):
        for who in ("A", "B", "C"):
            lines.append(f"1{i}.03.2024, 10:00 - {who}: hello")
    rep = run_all(parse("\n".join(lines)))
    assert rep["meta"]["kind"] == "group" and rep["meta"]["source"] == "whatsapp"
    assert rep["meta"]["unavailable"] == ["reactions", "replies", "calls"]
    assert rep["meta"]["chat_name"] == ""
    assert "reactions" in rep["sections"]


def test_telegram_meta_source():
    from tests.engine.factory import chat, msg, A, B
    rep = run_all(chat([msg(A, "2024-01-01T10:00:00", "a"), msg(B, "2024-01-01T10:01:00", "b")] * 5))
    assert rep["meta"]["source"] == "telegram" and rep["meta"]["unavailable"] == []


@pytest.mark.parametrize("payload,code", [
    ("just some random text\nnot a chat", "not_json"),
    (b"\xff\xfe\x00\x01binary", "not_json"),
    ("12.03.2024, 21:05 - A: one\n12.03.2024, 21:06 - B: two", "empty_chat"),
])
def test_unrecognized_and_empty(payload, code):
    with pytest.raises(ExportError) as e:
        parse(payload)
    assert e.value.code == code


def test_subject_change_with_colon_is_system_line():
    lines = ['08.12.2025, 09:01 - Айгуль изменил(а) тему на "a: b"',
             '08.12.2025, 09:02 - Bob changed the subject to “x: y”']
    lines += [f"0{1 + i % 9}.11.2025, 10:0{i % 10} - {'Айгуль' if i % 2 else 'Бакыт'}: hi {i}"
              for i in range(12)]
    chat = parse_export(io.BytesIO("\n".join(lines).encode()))
    assert sorted(p.name for p in chat.participants) == ["Айгуль", "Бакыт"]


def test_ios_ru_real_placeholders():
    # Line shapes taken from a real iOS export (ru locale, M/D/YY, 24h).
    m = "‎"
    rows = [f"[3/12/26, 12:28:49] Тико: {m}Сообщения и звонки защищены сквозным шифрованием.",
            f"[3/12/26, 12:30:00] Тико: {m}аудиофайл отсутствует",
            f"[3/12/26, 12:31:00] Тико: {m}Данное сообщение удалено.",
            f"[3/12/26, 12:32:00] Bek: {m}Аудиозвонок, {m}1 мин. 5 сек.",
            f"[3/12/26, 12:33:00] Bek: {m}Видеозвонок, {m}Нет ответа",
            f"[3/12/26, 12:34:00] Тико: {m}Пропущенный аудиозвонок, {m}Нажмите, чтобы перезвонить",
            f"[3/13/26, 12:35:00] Bek: ок {m}<Сообщение изменено>",
            f"[3/13/26, 12:36:00] Группа: {m}Bek добавил(а) Тико"]
    rows += [f"[3/{14 + i}/26, 10:00:00] {'Тико' if i % 2 else 'Bek'}: hi {i}" for i in range(12)]
    chat = parse_export(io.BytesIO("\n".join(rows).encode()))
    assert sorted(p.name for p in chat.participants) == ["Bek", "Тико"]
    assert [m.media for m in chat.messages if m.media] == ["voice"]
    assert [(c.duration, c.outcome) for c in chat.calls] == [(65, "completed"), (0, "missed"), (0, "missed")]
    edited = [m for m in chat.messages if m.edited]
    assert [m.text for m in edited] == ["ок"]
    assert chat.messages[0].ts.month == 3 and chat.messages[0].ts.day == 12
