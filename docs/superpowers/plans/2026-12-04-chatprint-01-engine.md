# Chatprint — План 1: движок анализа (engine) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Чистый Python-пакет `engine`, который потоково разбирает JSON-экспорт Telegram и выдаёт JSON-отчёт по контракту §6.3 спеки.

**Architecture:** `parser.py` (ijson) → `ParsedChat` (dataclasses) → `context.py` (сессии, общие индексы) → модули `analyzers/*` (по одному на секцию отчёта, чистые функции) → `runner.py` собирает `{"schema":1, "meta", "sections"}`. Без Django — тестируется и переиспользуется отдельно.

**Tech Stack:** Python 3.12, ijson, pymorphy3 + pymorphy3-dicts-ru, emoji, pytest.

**Spec:** `docs/superpowers/specs/2026-12-04-chatprint-design.md`

**Порядок планов:** 1 (этот) → 2 (бэкенд API) → 3 (фронтенд) → 4 (деплой).

## Global Constraints

- Python 3.12; пакет `engine` не импортирует Django.
- Константы — ровно из спеки §6.1, в `engine/constants.py`.
- Текст сообщений не попадает в отчёт, кроме слов/фраз/эмодзи в частотных списках.
- Все ключи по участникам — `from_id` (строка, напр. `"user123"`).
- Даты в отчёте: `"YYYY-MM-DD"`, месяцы `"YYYY-MM"`, моменты `"YYYY-MM-DDTHH:MM:SS"`.
- Каждая секция присутствует всегда, даже без данных (нули/пустые списки/`null`).
- `MAX_PARTICIPANTS = 2`, но ни один анализатор не предполагает ровно двух участников (кроме явно помеченных мест — нет таких).
- Комментарии в коде — на английском.

## Review Focus

1. **Не тот файл** (экспорт всего аккаунта, битый JSON, канал, «Избранное») — понятный код ошибки, не трейсбек. → тесты в Task 2.
2. **Неровные сообщения**: `text` как список сущностей, медиа без текста, `from: null` (удалённый аккаунт), сервисные сообщения кроме звонков. → тесты в Task 2.
3. **Один участник почти молчит** (никогда не отвечал, нет звонков, нет реакций) — нет деления на ноль, медианы `null`, радар с равными долями при нулевой сумме. → тест в Task 11.
4. **Большой файл** — 300 000 сообщений обрабатываются потоково за разумное время и память. → медленный тест в Task 11.
5. **Смешанный язык** — кыргызские слова без ң/ө/ү не искажаются pymorphy3 (напр. «салам» → «сало» без защиты). → тест в Task 1.

---

## File Structure

```
backend/
  pyproject.toml                 # deps + pytest config
  engine/
    __init__.py                  # re-exports parse_export, run_all, ExportError
    constants.py                 # §6.1
    errors.py                    # ExportError(code)
    models.py                    # Participant, Reaction, Message, Call, ParsedChat
    text.py                      # tokenize, normalize_word, is_stop, extract_emoji, LAUGH_RE, ...
    lexicon.py                   # affection/profanity word lists + match helpers
    data/stopwords_ru.txt
    data/stopwords_en.txt
    data/stopwords_ky.txt
    parser.py                    # parse_export(fp) -> ParsedChat
    context.py                   # Session, Context, build_context
    timeutil.py                  # day_key, month_key, iso helpers
    analyzers/
      __init__.py                # BASE_ANALYZERS, DERIVED_ANALYZERS registries
      volume.py  initiative.py  response.py  activity.py  night.py
      words.py   contagious.py  emoji_.py    laughter.py  affection.py  style.py
      media.py   calls.py       reactions.py replies.py
      dynamics.py records.py    awards.py    radar.py
    runner.py                    # run_all(chat, on_stage=None) -> dict
  tests/engine/
    factory.py                   # builders for export dicts
    test_text.py  test_parser.py  test_context.py  test_<analyzer>.py ...  test_runner.py
```

## Shared test factory (используется всеми задачами начиная с Task 2)

`tests/engine/factory.py`:

- `A = "user1"`, `B = "user2"`, `NAMES = {A: "Akai", B: "Aiperi"}`.
- `msg(author: str, ts: str, text: str | list = "", **extra) -> dict` — сообщение экспорта: `{"id": <auto-increment>, "type": "message", "date": ts, "from": NAMES[author], "from_id": author, "text": text, **extra}`. `ts` — `"2024-01-01T10:00:00"`.
- `call(author: str, ts: str, duration: int, reason: str = "hangup") -> dict` — сервисное сообщение `phone_call`.
- `export(messages: list[dict], *, chat_type="personal_chat", chat_id=42, name="Aiperi") -> bytes` — JSON-байты. Каждое сообщение **копируется** (`{**m, "id": i}`, i с 1 по порядку): тесты пишут `[msg(...)] * 5`, это один и тот же dict.
- `chat(messages, **kw) -> ParsedChat` — `parse_export(io.BytesIO(export(messages, **kw)))`.
- `at(minutes: int) -> str` — `"2024-01-01T10:00:00"` + minutes, ISO-строка (удобно для временных тестов).

---

### Task 1: Каркас проекта и обработка текста

**Files:**
- Create: `backend/pyproject.toml`, `backend/engine/__init__.py`, `backend/engine/constants.py`, `backend/engine/text.py`, `backend/engine/lexicon.py`, `backend/engine/data/stopwords_{ru,en,ky}.txt`
- Test: `backend/tests/engine/test_text.py`

**Interfaces:**
- Produces:
  - `engine.constants`: все константы §6.1 (`SESSION_GAP: timedelta`, `DAY_START_HOUR: int`, `NIGHT_HOURS: range`, `DOUBLE_TEXT_GAP`, `LAUGH_WINDOW`, `CONTAGION_MIN_DAYS: int`, `CONTAGION_MIN_ORIGIN_USES`, `CONTAGION_MIN_ADOPTER_USES`, `PAUSE_MIN_DAYS`, `MIN_RESPONSES_FOR_AWARD`, `MAX_PARTICIPANTS`, `MAX_UPLOAD_BYTES = 500 * 1024 * 1024`).
  - `engine.text.tokenize(text: str) -> list[str]` — слова (`[^\W\d_]+`), lower, длина ≥ 2.
  - `engine.text.normalize_word(word: str) -> str` — правила §6.2, `functools.lru_cache(maxsize=200_000)`.
  - `engine.text.lemmas(text: str) -> tuple[str, ...]` — `normalize_word` по `tokenize`, со стоп-словами.
  - `engine.text.is_stop(lemma: str) -> bool`.
  - `engine.text.extract_emoji(text: str) -> list[str]` — через `emoji.emoji_list`.
  - `engine.text.LAUGH_RE: re.Pattern`, `engine.text.is_laugh(text: str) -> bool`.
  - `engine.lexicon.CATEGORIES: dict[str, tuple[frozenset[str], tuple[str, ...]]]` — ключи `love, miss, thanks, sorry, tender, profanity` → (точные леммы, префиксы).
  - `engine.lexicon.matches(category: str, lemma: str) -> bool`.

- [x] **Step 1: pyproject**

`backend/pyproject.toml`: проект `chatprint-backend`, `requires-python = ">=3.12"`, зависимости `ijson>=3.3`, `pymorphy3>=2.0`, `pymorphy3-dicts-ru`, `emoji>=2.12`; dev: `pytest>=8`. `[tool.pytest.ini_options] testpaths=["tests"]`, `markers=["slow: long-running"]`, `addopts="-m 'not slow'"`.

Run: `cd backend && pip install -e '.[dev]' && pytest -q` → Expected: `no tests ran`.

- [x] **Step 2: Write the failing tests**

```python
# tests/engine/test_text.py
from engine.text import tokenize, normalize_word, lemmas, is_stop, extract_emoji, is_laugh
from engine.lexicon import matches

def test_tokenize_drops_digits_short_and_punct():
    assert tokenize("Привет!! Как дела, 2024 я ok?") == ["привет", "как", "дела", "ok"]

def test_russian_known_word_is_lemmatized():
    assert normalize_word("писала") == "писать"
    assert normalize_word("любимая") == "любимый"

def test_kyrgyz_special_letters_kept_as_is():
    assert normalize_word("сүйөмүн") == "сүйөмүн"
    assert normalize_word("жаңы") == "жаңы"

def test_kyrgyz_without_special_letters_not_mangled():
    assert normalize_word("кандай") == "кандай"
    assert normalize_word("жакшы") == "жакшы"
    # pymorphy3 knows "салам" as a Russian form of "сало" -> must be protected by KY_COMMON
    assert normalize_word("салам") == "салам"

def test_english_suffixes():
    assert normalize_word("messages") == "message"
    assert normalize_word("talking") == "talk"
    assert normalize_word("boss") == "boss"

def test_stopwords_all_languages():
    assert is_stop("и") and is_stop("the") and is_stop("жана")
    assert not is_stop("пицца")

def test_lemmas_keeps_stopwords():
    assert lemmas("я тебя люблю") == ("ты", "любить")   # "я" dropped: len < 2

def test_emoji():
    assert extract_emoji("ахах 😂😂 ok ❤️") == ["😂", "😂", "❤️"]

def test_laugh():
    for t in ["ахахах", "ХАХА", "хехе", "lol", "hahaha", "😂", ")))"]:
        assert is_laugh(t), t
    for t in ["хорошо", "ха", "ok", "))"]:
        assert not is_laugh(t), t

def test_lexicon():
    assert matches("love", "любить")
    assert matches("miss", "сагындым")      # prefix сагын
    assert matches("sorry", "кечирип")      # prefix кечир
    assert matches("thanks", "рахмат")
    assert not matches("love", "пицца")
```

- [x] **Step 3: Run — FAIL** `pytest tests/engine/test_text.py -v` → ImportError.

- [x] **Step 4: Implement**

- `text.py`: один `pymorphy3.MorphAnalyzer()` на модуль. `normalize_word`: если есть символ из `"ңөү"` → вернуть как есть; если все буквы латинские → правило §6.2 (снять `'s`; `-ing` если остаток ≥3; `-s` если остаток ≥3 и слово не на `ss`); иначе если `morph.word_is_known(word)` → `morph.parse(word)[0].normal_form.replace("ё", "е")`; иначе слово как есть. Стоп-слова читаются из трёх файлов `data/` в один `frozenset` при импорте.
- `LAUGH_RE` (re.IGNORECASE): `(?:а?х[аеи]){2,}|ха{2,}|\b(?:lol|lmao|kek)\b|(?:ha){2,}|😂|🤣|\){3,}`. `is_laugh = bool(LAUGH_RE.search(text))`.
- Стоп-слова: ru — стандартный список NLTK-размера (~150 слов, включая местоимения, предлоги, союзы, частицы, «это», «вот», «ну», «да», «нет», «ага»); en — ~150 (NLTK); ky — минимум: `жана, менен, үчүн, бул, ал, мен, сен, биз, силер, алар, эмес, да, де, го, бир, ошол, ушул, эле, деп, бар, жок, ооба, ии, мага, сага, ага, ким, эмне, кайда, качан, кантип, анан, бирок, же, дагы, эч, ар, болуп, болот` (и т.п. — исполнитель может дополнить).
- `lexicon.py` — списки из §6.4; profanity — корни русского мата (6–10 префиксов), английские `fuck`, `shit`, `bitch`; кыргызские — по желанию исполнителя. `matches`: `lemma in exact or lemma.startswith(prefixes)`.

- [x] **Step 5: Run — PASS** `pytest tests/engine/test_text.py -v`. В `text.py` обязательно множество `KY_COMMON` (`engine/data/ky_common.txt`, ~200 частых кыргызских слов без ң/ө/ү: салам, кандай, жакшы, рахмат, кана, бала, ата, апа, эже, байке, кайда, азыр, эртең, кечээ, и т.п.) — они пропускают лемматизацию. Проверено: pymorphy3 превращает «салам» в «сало»; «кандай», «жакшы», «кароч», «имба» он не знает и оставляет как есть.

- [x] **Step 6: Commit** `git add backend && git commit -m "feat(engine): text normalization, stopwords, lexicon"`

---

### Task 2: Модели и потоковый парсер

**Files:**
- Create: `backend/engine/errors.py`, `backend/engine/models.py`, `backend/engine/parser.py`, `backend/tests/engine/factory.py`
- Test: `backend/tests/engine/test_parser.py`

**Interfaces:**
- Consumes: `engine.text.lemmas`, `engine.constants.MAX_PARTICIPANTS`.
- Produces:
  ```python
  class ExportError(Exception):
      code: str   # not_json | full_account_export | unsupported_chat_type | group_not_supported_yet | empty_chat

  @dataclass(frozen=True, slots=True)
  class Participant: id: str; name: str

  @dataclass(frozen=True, slots=True)
  class Reaction: emoji: str; count: int; from_ids: tuple[str, ...]

  @dataclass(slots=True)
  class Message:
      id: int; author: str; ts: datetime; text: str
      lemmas: tuple[str, ...] = ()
      reply_to: int | None = None
      edited: bool = False
      forwarded_from: str | None = None
      media: str | None = None        # voice|video_note|sticker|gif|video|audio|photo|file|location|poll
      duration: int = 0
      sticker_emoji: str | None = None
      links: tuple[str, ...] = ()     # domains, without "www."
      reactions: tuple[Reaction, ...] = ()

  @dataclass(frozen=True, slots=True)
  class Call: author: str; ts: datetime; duration: int; outcome: str  # completed|missed|busy

  @dataclass(slots=True)
  class ParsedChat:
      chat_id: int; name: str; chat_type: str
      participants: list[Participant]   # order of first appearance
      messages: list[Message]           # sorted by (ts, id)
      calls: list[Call]
      @property
      def pids(self) -> list[str]: ...

  def parse_export(fp: BinaryIO) -> ParsedChat
  ```

- [x] **Step 1: Write the factory** (`tests/engine/factory.py`, по описанию в начале плана).

- [x] **Step 2: Write the failing tests**

```python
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
```

- [x] **Step 3: Run — FAIL.**

- [x] **Step 4: Implement `parse_export`**

Читать заголовок и `messages` за один проход `ijson.parse`/`ijson.kvitems` нельзя одновременно, поэтому: `fp.seek(0)` + `ijson.items(fp, "type")`-подобные вызовы дороги. Алгоритм: один проход `ijson.parse(fp, use_float=True)`, вручную собирать верхнеуровневые скаляры (`name`, `type`, `id`), при встрече ключа `chats` → `full_account_export`, а элементы `messages.item` собирать через `ijson.ObjectBuilder` по событиям префикса `messages.item`. Любое `ijson.JSONError`/`UnicodeDecodeError` → `not_json`. Отсутствие `messages` → `not_json`.
- Неподдерживаемые типы: `saved_messages`, `bot_chat`, `private_channel`, `public_channel` → `unsupported_chat_type`; `private_group`, `private_supergroup`, `public_supergroup` → `group_not_supported_yet`.
- `text`: строка или список (строки + `obj["text"]`), склеить.
- `links`: из `text_entities` с типом `link` (текст) или `text_link` (поле `href`); домен через `urllib.parse.urlsplit`, если схемы нет — добавить `http://`; убрать `www.`.
- `media` mapping: `voice_message→voice`, `video_message→video_note`, `sticker→sticker`, `animation→gif`, `video_file→video`, `audio_file→audio`; иначе наличие `photo→photo`, `file→file`, `location_information→location`, `poll→poll`.
- Звонки: `type=="service" and action=="phone_call"`; outcome: `missed→missed`, `busy→busy`, иначе `completed` если duration > 0, иначе `missed`.
- Имена: последнее непустое `from`/`actor` по id; `None` везде → `"Deleted Account"`.
- После прохода: >`MAX_PARTICIPANTS` авторов → `group_not_supported_yet`; сообщений < 10 → `empty_chat`. Сортировка `messages` по `(ts, id)`.
- `lemmas` заполнять через `engine.text.lemmas(text)` при создании `Message`.
- `engine/__init__.py`: `from .parser import parse_export; from .errors import ExportError; from .runner import run_all` (runner появится в Task 11 — до тех пор импорт runner закомментирован или ленивый).

- [x] **Step 5: Run — PASS** `pytest tests/engine/test_parser.py -v`.
- [x] **Step 6: Commit** `feat(engine): streaming Telegram export parser`

---

### Task 3: Контекст — сессии, сутки, хелперы времени

**Files:**
- Create: `backend/engine/context.py`, `backend/engine/timeutil.py`
- Test: `backend/tests/engine/test_context.py`

**Interfaces:**
- Produces:
  ```python
  # timeutil.py
  def day_key(ts: datetime) -> str      # calendar date shifted by DAY_START_HOUR: 2024-01-02T03:00 -> "2024-01-01"
  def date_key(ts: datetime) -> str     # plain calendar date "YYYY-MM-DD"
  def month_key(ts: datetime) -> str    # "YYYY-MM"
  def iso(ts: datetime) -> str          # "YYYY-MM-DDTHH:MM:SS"
  def median_int(values: list[float]) -> int | None
  def percentile_int(values: list[float], q: float) -> int | None

  # context.py
  @dataclass(frozen=True, slots=True)
  class Session: start: int; end: int    # inclusive indices into chat.messages

  @dataclass(slots=True)
  class Context:
      chat: ParsedChat
      pids: list[str]
      sessions: list[Session]
      responses: dict[str, list[tuple[int, int]]]   # pid -> [(seconds, index_of_reply)]

  def build_context(chat: ParsedChat) -> Context
  ```
- `responses` — по §6.4 «Ответ»: сообщение `p`, идущее сразу за сообщением другого в той же сессии.

- [x] **Step 1: Failing tests**

```python
from engine.context import build_context
from engine.timeutil import day_key, median_int
from tests.engine.factory import A, B, msg, chat, at
from datetime import datetime

def test_day_key_shift():
    assert day_key(datetime(2024, 1, 2, 3, 0)) == "2024-01-01"
    assert day_key(datetime(2024, 1, 2, 5, 0)) == "2024-01-02"

def test_sessions_split_by_6h():
    ms = [msg(A, at(0)), msg(B, at(1)), msg(A, at(2)),
          msg(B, at(2 + 6 * 60)),           # exactly 6h later -> new session
          msg(A, at(2 + 6 * 60 + 5))] + [msg(B, at(2000 + i)) for i in range(5)]
    ctx = build_context(chat(ms))
    assert [(s.start, s.end) for s in ctx.sessions][:2] == [(0, 2), (3, 4)]

def test_responses():
    ms = [msg(A, at(0)), msg(B, at(3)), msg(B, at(4)), msg(A, at(10))] + [msg(A, at(1000 + i)) for i in range(6)]
    ctx = build_context(chat(ms))
    assert [s for s, _ in ctx.responses[B]] == [180]
    assert [s for s, _ in ctx.responses[A]] == [360]

def test_median():
    assert median_int([]) is None
    assert median_int([1, 2, 10]) == 2
```

- [x] **Step 2: Run — FAIL.** - [x] **Step 3: Implement.** - [x] **Step 4: Run — PASS.**
- [x] **Step 5: Commit** `feat(engine): sessions, responses, time helpers`

---

### Task 4: Объём, инициатива, скорость ответа

**Files:**
- Create: `backend/engine/analyzers/__init__.py`, `volume.py`, `initiative.py`, `response.py`
- Test: `backend/tests/engine/test_volume_initiative_response.py`

**Interfaces:**
- Consumes: `Context`, `timeutil`.
- Produces: каждый модуль `analyze(ctx: Context) -> dict` с формой секции из спеки §6.3 (`volume`, `initiative`, `response`). Хелпер в `analyzers/__init__.py`: `def per_pid(ctx, default) -> dict[str, Any]` — словарь со всеми pid. Реестр `BASE_ANALYZERS: dict[str, Callable[[Context], dict]]` дополняется по мере задач (порядок = порядок секций в спеке).

- [x] **Step 1: Failing tests**

```python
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
```

- [x] **Step 2: Run — FAIL.**
- [x] **Step 3: Implement** по определениям §6.4. `words` = `len(tokenize(text))`, `chars` = `len(text)`, `avg_words` округлять до 2 знаков, `share` — до 4. `by_hour` — медиана ответов по часу сообщения-ответа. `longest_ignore` — пробег по всем сообщениям (не только внутри сессии); `date` — `date_key` сообщения другого.
- [x] **Step 4: Run — PASS.** - [x] **Step 5: Commit** `feat(engine): volume, initiative, response analyzers`

---

### Task 5: Время и ночь

**Files:** Create `analyzers/activity.py`, `analyzers/night.py`; Test `tests/engine/test_activity_night.py`

**Interfaces:** `activity.analyze(ctx) -> dict`, `night.analyze(ctx) -> dict` — формы из §6.3.

- [ ] **Step 1: Failing tests**

```python
def test_heatmap_calendar_monthly_busiest():
    # 2024-01-01 is Monday
    ms = [msg(A, "2024-01-01T10:15:00")] * 3 + [msg(B, "2024-01-01T10:40:00")] * 2 + \
         [msg(B, "2024-02-03T23:00:00")] * 6
    a = activity.analyze(ctx_of(ms))
    assert a["heatmap"][A][0][10] == 3 and a["heatmap"][B][5][23] == 6
    assert a["calendar"] == {"2024-01-01": 5, "2024-02-03": 6}
    assert a["monthly"]["2024-01"] == {A: 3, B: 2}
    assert a["busiest_day"] == {"date": "2024-02-03", "count": 6}
    assert a["both_active_by_hour"][10] == 1 and a["both_active_by_hour"][23] == 0

def test_streak():
    days = ["2024-03-01", "2024-03-02", "2024-03-03", "2024-03-05"]
    ms = [msg(A if i % 2 else B, f"{d}T12:00:00") for d in days for i in range(3)]
    s = activity.analyze(ctx_of(ms))["longest_streak"]
    assert s == {"days": 3, "start": "2024-03-01", "end": "2024-03-03"}

def test_chronotype():
    ms = [msg(A, f"2024-01-0{d}T23:30:00") for d in range(1, 8)] + \
         [msg(B, f"2024-01-0{d}T07:00:00") for d in range(1, 8)]
    assert activity.analyze(ctx_of(ms))["chronotype"] == {A: "owl", B: "lark"}

def test_night():
    ms = [msg(A, "2024-01-01T22:00:00"), msg(B, "2024-01-02T02:00:00"),     # day 01: last = B (02:00)
          msg(A, "2024-01-02T08:00:00"), msg(B, "2024-01-02T09:00:00")] + \
         [msg(B, "2024-01-03T12:00:00")] * 8
    n = night.analyze(ctx_of(ms))
    assert n["messages"] == {A: 0, B: 1}
    assert n["first_in_morning"] == {A: 2, B: 1}   # days 01 (A 22:00), 02 (A 08:00), 03 (B)
    assert n["last_before_sleep"][B] == 3
```

- [ ] **Step 2–4:** FAIL → implement (streak — по `date_key`, а не `day_key`; heatmap — `ts.weekday()`, `ts.hour`) → PASS.
- [ ] **Step 5: Commit** `feat(engine): activity and night analyzers`

---

### Task 6: Слова

**Files:** Create `analyzers/words.py`; Test `tests/engine/test_words.py`

**Interfaces:** `words.analyze(ctx) -> dict` (§6.3 `words`). Внутренне экспортирует `def counters(ctx) -> dict[str, Counter[str]]` (не-стоп леммы по pid) — переиспользуется в `contagious`.

- [ ] **Step 1: Failing tests**

```python
def test_top_unique_vocab():
    ms = [msg(A, at(i), "пицца пицца и кот") for i in range(4)] + \
         [msg(B, at(10 + i), "кот бежит") for i in range(4)]
    w = words.analyze(ctx_of(ms))
    assert w["top"][A][0] == ["пицца", 8]
    assert ["и", 4] not in w["top"][A]                 # stopword excluded
    assert w["unique"][A] == [["пицца", 8]]
    assert w["unique"][B] == [["бежать", 4]]
    assert w["vocabulary"] == {A: 2, B: 2}

def test_phrases_questions_profanity_monthly():
    ms = [msg(A, f"2024-01-0{i}T10:00:00", "доброе утро?") for i in range(1, 5)] + \
         [msg(B, f"2024-02-0{i}T10:00:00", "блин ок") for i in range(1, 7)]
    w = words.analyze(ctx_of(ms))
    assert w["phrases"][A][0] == ["добрый утро", 4]
    assert w["questions"] == {A: 4, B: 0}
    assert "утро" in w["monthly_top"] and w["monthly_top"]["утро"]["2024-01"] == {A: 4, B: 0}
```

- [ ] **Step 2–4:** FAIL → implement (`top` 50, `unique` 20 с порогом ≥3, `phrases` 20 с порогом ≥3, n-граммы по `lemmas` с исключением тех, где все элементы стоп-слова; `monthly_top` — объединение топ-50 всех участников; profanity — `lexicon.matches("profanity", lemma)` счётом сообщений) → PASS.
- [ ] **Step 5: Commit** `feat(engine): words analyzer`

---

### Task 7: Заразные слова

**Files:** Create `analyzers/contagious.py`; Test `tests/engine/test_contagious.py`

**Interfaces:** `contagious.analyze(ctx) -> list[dict]` (§6.3, ≤20, сортировка по `adopter_uses` desc, затем `word`).

- [ ] **Step 1: Failing tests**

```python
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
```

- [ ] **Step 2–4:** FAIL → implement по §6.4 (одним проходом: первые употребления и счётчики «до момента» по каждому pid; для N участников — origin = первый, adopter — каждый последующий, удовлетворяющий порогам; одна запись на пару (word, adopter)) → PASS.
- [ ] **Step 5: Commit** `feat(engine): contagious words analyzer`

---

### Task 8: Эмодзи, смех, нежность, стиль

**Files:** Create `analyzers/emoji_.py`, `laughter.py`, `affection.py`, `style.py`; Test `tests/engine/test_expressive.py`

**Interfaces:** `analyze(ctx) -> dict` в каждом; ключи секций `emoji`, `laughter`, `affection`, `style`.

- [ ] **Step 1: Failing tests**

```python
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
```

- [ ] **Step 2–4:** FAIL → implement (§6.4) → PASS. Счётчики affection — по сообщениям (сообщение с двумя словами love = 1).
- [ ] **Step 5: Commit** `feat(engine): emoji, laughter, affection, style analyzers`

---

### Task 9: Медиа, звонки, реакции, реплаи

**Files:** Create `analyzers/media.py`, `calls.py`, `reactions.py`, `replies.py`; Test `tests/engine/test_interactions.py`

**Interfaces:** `analyze(ctx) -> dict`; ключи `media`, `calls`, `reactions`, `replies`. Для `replies.longest_thread` — `date` = `date_key` первого сообщения ветки.

- [ ] **Step 1: Failing tests**

```python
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
    rp = replies.analyze(ctx_of(ms))
    assert rp["made"] == {A: 1, B: 2} and rp["received"] == {A: 2, B: 1}
    assert rp["longest_thread"] == {"length": 4, "date": "2024-01-01"}
```

- [ ] **Step 2–4:** FAIL → implement → PASS. `avg_seconds` — среднее по состоявшимся (`completed`) звонкам, 0 если их нет; `total_seconds` — сумма их длительностей. (Реплай на отсутствующее в экспорте сообщение не учитывается в `received`, но учитывается в `made`.)
- [ ] **Step 5: Commit** `feat(engine): media, calls, reactions, replies analyzers`

---

### Task 10: Динамика и рекорды

**Files:** Create `analyzers/dynamics.py`, `records.py`; Test `tests/engine/test_dynamics_records.py`

**Interfaces:** `dynamics.analyze(ctx) -> dict`, `records.analyze(ctx) -> dict` (§6.3).

- [ ] **Step 1: Failing tests**

```python
def test_dynamics():
    ms = [msg(A, "2024-01-01T10:00:00"), msg(B, "2024-01-01T10:05:00"), msg(A, "2024-01-01T10:06:00"),
          msg(B, "2024-01-20T10:00:00")] + [msg(A, f"2024-02-01T10:0{i}:00") for i in range(6)]
    d = dynamics.analyze(ctx_of(ms))
    assert d["balance_monthly"]["2024-01"] == {A: 0.5, B: 0.5}
    assert d["balance_monthly"]["2024-02"] == {A: 1.0, B: 0.0}
    assert d["response_monthly"]["2024-01"][B] == 300
    assert d["pauses"][0] == {"start": "2024-01-01", "end": "2024-01-20", "days": 18, "returned_by": B}
    assert d["first_message"] == {"date": "2024-01-01", "by": A}

def test_records():
    ms = [msg(A, at(0), "один два три четыре пять"), msg(B, at(1), "ок"), msg(A, at(2), "ок")] + \
         [msg(B, at(1000 + i), "x") for i in range(7)]
    r = records.analyze(ctx_of(ms))
    assert r["longest_session"]["messages"] == 7
    assert r["longest_message"][A] == {"words": 5, "date": "2024-01-01"}
    assert r["peak_hour"]["count"] >= 3
```

> `pauses.days` — целые полные сутки (`(end_ts - start_ts).days`); `start`/`end` — `date_key` сообщений по краям паузы. `longest_session.minutes` — целые минуты. `peak_hour.hour_start` — `"YYYY-MM-DDTHH:00:00"`.

- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `feat(engine): dynamics and records analyzers`

---

### Task 11: Награды, радар, runner, end-to-end

**Files:**
- Create: `analyzers/awards.py`, `analyzers/radar.py`, `engine/runner.py`
- Modify: `engine/__init__.py` (экспорт `run_all`), `analyzers/__init__.py` (`DERIVED_ANALYZERS`)
- Test: `tests/engine/test_runner.py`, `tests/engine/test_perf.py`

**Interfaces:**
- Produces:
  - `awards.derive(sections: dict, pids: list[str]) -> list[dict]` — 10 наград в порядке §6.4.
  - `radar.derive(sections: dict, pids: list[str]) -> dict`.
  - `runner.run_all(chat: ParsedChat, on_stage: Callable[[str], None] | None = None) -> dict` — вызывает `on_stage("count")` перед volume…media/calls/reactions/replies, `on_stage("words")` перед words/contagious/emoji/laughter/affection/style, `on_stage("charts")` перед dynamics/records/awards/radar. Возвращает `{"schema": 1, "meta": {...}, "sections": {...}}` — все 20 ключей секций §6.3.
  - Результат должен проходить `json.dumps(report, ensure_ascii=False)` без кастомного encoder.

- [ ] **Step 1: Failing tests**

```python
import json
from engine import run_all
SECTION_KEYS = {"volume","initiative","response","activity","night","words","contagious","emoji","laughter",
                "affection","style","media","calls","reactions","replies","dynamics","records","awards","radar"}

def sample():
    ms = []
    for d in range(1, 29):
        ms += [msg(A, f"2024-02-{d:02d}T22:00:00", "привет как ты 😂"),
               msg(B, f"2024-02-{d:02d}T22:03:00", "ахах норм, люблю"),
               msg(A, f"2024-02-{d:02d}T22:04:00", media_type="voice_message", duration_seconds=9)]
    return chat(ms)

def test_report_shape_and_json():
    stages = []
    r = run_all(sample(), on_stage=stages.append)
    assert stages == ["count", "words", "charts"]
    assert r["schema"] == 1 and set(r["sections"]) == SECTION_KEYS
    assert r["meta"]["message_count"] == 84 and r["meta"]["participants"][0] == {"id": A, "name": "Akai"}
    json.dumps(r, ensure_ascii=False)

def test_awards():
    aw = {a["key"]: a for a in run_all(sample())["sections"]["awards"]}
    assert aw["voice_king"]["winner"] == A and aw["voice_king"]["value"] == 28
    assert aw["laugh_maker"]["winner"] == A
    assert aw["speedrunner"]["winner"] == A          # A replies in 60s, B in 180s; 28 replies each
    assert aw["caller"]["winner"] is None            # no calls -> null

def test_one_sided_chat_no_crash():
    r = run_all(chat([msg(A, at(i), "алло") for i in range(30)] + [msg(B, at(40), "ок")]))
    vals = r["sections"]["radar"]["values"]
    assert all(0 <= v <= 100 for v in vals[A] + vals[B])
    assert all(98 <= a + b <= 102 for a, b in zip(vals[A], vals[B]))   # shares per axis, rounding
    assert r["sections"]["calls"]["longest"] is None
```

- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement** awards (§6.4, ничья/все нули → `winner: null`, `value` — значение победителя), radar (§6.4: при сумме 0 — равные доли; speed: `1/median` если median не `None` и > 0, иначе 0), runner, `meta` (`days_span` = `(last - first).days + 1`).
- [ ] **Step 4: Run — PASS.**
- [ ] **Step 5: Perf test (slow)**

```python
# tests/engine/test_perf.py
import io, time, json, pytest, random
@pytest.mark.slow
def test_300k_messages_under_90s():
    # build export bytes directly (~300k messages, mixed ru/ky/en words, emoji, some voice)
    ...
    t = time.perf_counter(); run_all(parse_export(io.BytesIO(payload))); assert time.perf_counter() - t < 90
```

Run: `pytest -m slow -v` → PASS. Если медленно — профилировать (`cProfile`), главные кандидаты: `normalize_word` (кэш), повторные проходы по сообщениям в анализаторах.

- [ ] **Step 6: Full suite** `pytest -q` → all PASS.
- [ ] **Step 7: Commit** `feat(engine): awards, radar, runner; end-to-end report`
