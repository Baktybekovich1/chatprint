# Chatprint — План 2: бэкенд API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Django-проект: вход через Google, загрузка экспорта, анализ в Celery через `engine`, «Мои отчёты» с версиями, шеринг по ссылке с переименованием участников.

**Architecture:** Django 5 + DRF, сессионная авторизация (cookie) + CSRF, один домен с фронтом (nginx проксирует `/api/`). Загрузка сохраняется в общий том, задача Celery `analyze_version` вызывает `engine.parse_export` + `engine.run_all`, пишет JSON в `ReportVersion.data`, удаляет файл в `finally`.

**Tech Stack:** Python 3.12, Django 5.1, djangorestframework 3.15, psycopg 3, Celery 5 + Redis, google-auth, pytest-django.

**Spec:** `docs/superpowers/specs/2026-12-04-chatprint-design.md` (§4, §7)

**Зависит от:** План 1 (`engine`).

## Global Constraints

- Все эндпоинты под `/api/`, JSON, сессия + CSRF (`X-CSRFToken`), кроме `GET /api/public/<token>` и `GET /api/auth/csrf`.
- Лимит загрузки 500 МБ (`engine.constants.MAX_UPLOAD_BYTES`); 1 активная обработка на пользователя; 20 загрузок за последние 24 часа.
- Исходный файл удаляется в `finally` задачи; периодическая чистка файлов старше 1 часа.
- Никаких полей с текстом сообщений в моделях.
- Конфигурация через переменные окружения: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DATABASE_URL` (если не задан — SQLite для тестов), `REDIS_URL`, `GOOGLE_CLIENT_ID`, `UPLOAD_DIR` (по умолчанию `/data/uploads`), `SITE_URL`.
- Комментарии в коде — на английском.

## Review Focus

1. **Чужой отчёт** — пользователь подставляет чужой `version_id`/`chat_id` → 404 (не 403, чтобы не раскрывать существование). → тесты в Task 5.
2. **Выключенная ссылка / несуществующий токен** → 404; после повторного включения токен тот же. → Task 6.
3. **Задача упала посреди анализа** (исключение не `ExportError`) → статус `failed`, `error_code="internal"`, файл всё равно удалён. → Task 4.
4. **Повторная загрузка того же чата** → новая версия в существующем `Chat`, старая не тронута. → Task 4.
5. **Загрузка, пока предыдущая ещё обрабатывается** → 429 `{"code": "busy"}`. → Task 3.

---

## File Structure

```
backend/
  manage.py
  config/__init__.py  settings.py  urls.py  celery.py  wsgi.py
  accounts/  __init__.py apps.py models.py views.py urls.py admin.py migrations/
  reports/   __init__.py apps.py models.py views.py serializers.py services.py tasks.py urls.py admin.py migrations/
  tests/api/ conftest.py test_auth.py test_upload.py test_task.py test_reports.py test_share.py test_cleanup.py
  tests/api/fixtures/small_export.json      # ~40 messages, 2 people, produced by tests/engine/factory.export
```

---

### Task 1: Каркас Django, пользователь, настройки

**Files:** Create `manage.py`, `config/*`, `accounts/models.py`, `accounts/apps.py`, `tests/api/conftest.py`; Modify `pyproject.toml` (deps: `django>=5.1,<5.2`, `djangorestframework>=3.15`, `psycopg[binary]>=3.2`, `dj-database-url>=2.2`, `celery[redis]>=5.4`, `google-auth>=2.30`, `requests`, `gunicorn`; dev: `pytest-django>=4.9`).

**Interfaces:**
- Produces: `accounts.User(AbstractUser)` с полями `google_sub: CharField(64, unique, null)`, `email` unique; `AUTH_USER_MODEL = "accounts.User"`. Фикстуры в `conftest.py`: `user` (создаёт User), `client_auth` (DRF `APIClient` с `force_login(user)` и `enforce_csrf_checks=False`), `other_user`, `settings_tmp_upload` (подменяет `UPLOAD_DIR` на `tmp_path`), `celery_eager` (`CELERY_TASK_ALWAYS_EAGER=True`).
- `GET /api/health` → `{"ok": true}`.

- [x] **Step 1: Failing test** `tests/api/test_auth.py::test_health`: `client.get("/api/health").json() == {"ok": True}`.
- [x] **Step 2: Run — FAIL.**
- [x] **Step 3: Implement** settings: `INSTALLED_APPS` + `rest_framework`, `accounts`, `reports`; `REST_FRAMEWORK = {"DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"], "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"]}`; `SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = not DEBUG`; `SESSION_COOKIE_SAMESITE = "Lax"`; `CSRF_TRUSTED_ORIGINS = [SITE_URL]`; `DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024`; `FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024` (большие файлы — во временный файл на диске); `FILE_UPLOAD_TEMP_DIR = UPLOAD_DIR`; Celery: `config/celery.py` стандартный, `CELERY_BROKER_URL = REDIS_URL`. `pytest.ini_options`: `DJANGO_SETTINGS_MODULE = "config.settings"`.
- [x] **Step 4: Run — PASS**, `python manage.py makemigrations accounts` → миграция создана.
- [x] **Step 5: Commit** `feat(api): django skeleton, custom user`

---

### Task 2: Вход через Google

**Files:** Create `accounts/views.py`, `accounts/urls.py`; Test `tests/api/test_auth.py`

**Interfaces:**
- `GET /api/auth/csrf` (AllowAny) → 204, ставит cookie `csrftoken` (`ensure_csrf_cookie`).
- `POST /api/auth/google {credential: str}` (AllowAny) → 200 `{"id", "email", "name"}`; невалидный токен → 400 `{"code": "invalid_token"}`.
- `GET /api/auth/me` → 200 то же / 403 без входа.
- `POST /api/auth/logout` → 204.
- `DELETE /api/auth/me` → 204, удаляет пользователя (каскадом всё), разлогинивает.
- Внутренний хелпер: `accounts.views.verify_google_token(credential: str) -> dict` (обёртка над `google.oauth2.id_token.verify_oauth2_token(credential, google.auth.transport.requests.Request(), settings.GOOGLE_CLIENT_ID)`), мокается в тестах.

- [x] **Step 1: Failing tests**

```python
from unittest.mock import patch
INFO = {"sub": "g-1", "email": "a@x.kg", "given_name": "Akai", "email_verified": True}

@patch("accounts.views.verify_google_token", return_value=INFO)
def test_google_login_creates_and_reuses_user(_v, client, db):
    r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 200 and r.json()["email"] == "a@x.kg"
    client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    from accounts.models import User
    assert User.objects.count() == 1
    assert client.get("/api/auth/me").json()["name"] == "Akai"

@patch("accounts.views.verify_google_token", side_effect=ValueError("bad"))
def test_google_login_invalid(_v, client, db):
    r = client.post("/api/auth/google", {"credential": "t"}, content_type="application/json")
    assert r.status_code == 400 and r.json() == {"code": "invalid_token"}

def test_me_requires_login(client, db):
    assert client.get("/api/auth/me").status_code == 403

def test_delete_account(client_auth, user):
    assert client_auth.delete("/api/auth/me").status_code == 204
    from accounts.models import User
    assert not User.objects.filter(pk=user.pk).exists()
```

- [x] **Step 2: Run — FAIL.**
- [x] **Step 3: Implement.** `email_verified` != True → `invalid_token`. Пользователь ищется по `google_sub`; `username = "g_" + sub`. После `login()` вызвать `rotate_token(request)` не нужно — Django делает это сам.
- [x] **Step 4: Run — PASS.** - [x] **Step 5: Commit** `feat(api): google sign-in`

---

### Task 3: Модели отчётов и загрузка файла

**Files:** Create `reports/models.py`, `reports/views.py` (upload), `reports/urls.py`; Test `tests/api/test_upload.py`

**Interfaces:**
- Produces:
  ```python
  class Chat(Model):
      owner = FK(User, CASCADE, related_name="chats")
      tg_chat_id = BigIntegerField()
      title = CharField(200)
      created_at = DateTimeField(auto_now_add=True)
      class Meta: constraints = [UniqueConstraint(fields=["owner", "tg_chat_id"], name="uniq_owner_chat")]

  class ReportVersion(Model):
      class Status(TextChoices): PENDING="pending"; PROCESSING="processing"; DONE="done"; FAILED="failed"
      id = UUIDField(primary_key=True, default=uuid4)
      owner = FK(User, CASCADE, related_name="versions")
      chat = FK(Chat, CASCADE, null=True, related_name="versions")
      status = CharField(12, choices=Status, default=PENDING)
      stage = CharField(12, blank=True)          # parse|count|words|charts
      error_code = CharField(40, blank=True)
      data = JSONField(null=True)
      message_count = IntegerField(default=0)
      first_date = DateField(null=True); last_date = DateField(null=True)
      upload_path = CharField(500, blank=True)    # cleared after processing
      created_at = DateTimeField(auto_now_add=True)

  class ShareLink(Model):
      version = OneToOneField(ReportVersion, CASCADE, related_name="share")
      token = UUIDField(unique=True, default=uuid4)
      enabled = BooleanField(default=False)
      aliases = JSONField(default=dict)           # {pid: "Name" | None}
  ```
- `POST /api/uploads` multipart `file` → 202 `{"version_id": "<uuid>"}` и `analyze_version.delay(str(id))` (через `transaction.on_commit`).
- Ошибки: нет файла → 400 `{"code": "no_file"}`; > 500 МБ → 413 `{"code": "too_large"}`; есть версия этого пользователя в `pending|processing` → 429 `{"code": "busy"}`; ≥ 20 версий за 24 ч → 429 `{"code": "daily_limit"}`.
- Файл сохраняется как `UPLOAD_DIR/<uuid>.json` (переместить `TemporaryUploadedFile` через `shutil.move(f.temporary_file_path(), ...)`, для in-memory — записать чанками).

- [x] **Step 1: Failing tests**

```python
from unittest.mock import patch
from django.core.files.uploadedfile import SimpleUploadedFile

@patch("reports.views.analyze_version")
def test_upload_creates_pending_version(task, client_auth, settings_tmp_upload, django_capture_on_commit_callbacks):
    f = SimpleUploadedFile("result.json", b'{"messages": []}', content_type="application/json")
    with django_capture_on_commit_callbacks(execute=True):
        r = client_auth.post("/api/uploads", {"file": f}, format="multipart")
    assert r.status_code == 202
    from reports.models import ReportVersion
    v = ReportVersion.objects.get(pk=r.json()["version_id"])
    assert v.status == "pending" and v.upload_path.endswith(".json")
    task.delay.assert_called_once_with(str(v.pk))

def test_upload_requires_login(client, db):
    assert client.post("/api/uploads").status_code == 403

@patch("reports.views.analyze_version")
def test_busy(task, client_auth, user, settings_tmp_upload):
    from reports.models import ReportVersion
    ReportVersion.objects.create(owner=user, status="processing")
    f = SimpleUploadedFile("r.json", b"{}")
    r = client_auth.post("/api/uploads", {"file": f}, format="multipart")
    assert r.status_code == 429 and r.json() == {"code": "busy"}

@patch("reports.views.analyze_version")
def test_too_large(task, client_auth, settings_tmp_upload, monkeypatch):
    monkeypatch.setattr("reports.views.MAX_UPLOAD_BYTES", 10)
    r = client_auth.post("/api/uploads", {"file": SimpleUploadedFile("r.json", b"x" * 11)}, format="multipart")
    assert r.status_code == 413 and r.json() == {"code": "too_large"}
```

- [x] **Step 2: FAIL** → **Step 3: Implement** (+ `makemigrations reports`) → **Step 4: PASS.**
- [x] **Step 5: Commit** `feat(api): report models and upload endpoint`

---

### Task 4: Задача анализа

**Files:** Create `reports/tasks.py`; Test `tests/api/test_task.py`, `tests/api/fixtures/small_export.json`

**Interfaces:**
- Consumes: `engine.parse_export`, `engine.run_all`, `engine.ExportError`.
- Produces: `reports.tasks.analyze_version(version_id: str) -> None` (Celery `shared_task`, `acks_late=True`, `time_limit=900`).
  1. status=`processing`, stage=`parse`; открыть файл (`rb`), `parse_export`.
  2. `Chat.objects.get_or_create(owner, tg_chat_id=chat.chat_id, defaults={"title": chat.name})`; привязать.
  3. `run_all(chat, on_stage=<сохраняет stage через .update()>)`.
  4. status=`done`, `data`, `message_count`, `first_date`, `last_date`.
  5. `except ExportError as e` → `failed`, `error_code=e.code`; `except Exception` → `failed`, `error_code="internal"` + логирование.
  6. `finally`: удалить файл (игнорировать `FileNotFoundError`), `upload_path=""`.

- [x] **Step 1: Generate fixture** — скрипт в тесте/conftest: `export([...40 messages between A and B...], chat_id=777, name="Aiperi")` из `tests/engine/factory.py`, записать в `tests/api/fixtures/small_export.json` (коммитится).
- [x] **Step 2: Failing tests**

```python
import shutil, pathlib
FIX = pathlib.Path(__file__).parent / "fixtures" / "small_export.json"

def make_version(user, tmp_path, content: bytes | None = None):
    from reports.models import ReportVersion
    p = tmp_path / "u.json"
    p.write_bytes(content if content is not None else FIX.read_bytes())
    return ReportVersion.objects.create(owner=user, upload_path=str(p))

def test_success(user, tmp_path):
    from reports.tasks import analyze_version
    v = make_version(user, tmp_path); analyze_version(str(v.pk)); v.refresh_from_db()
    assert v.status == "done" and v.data["schema"] == 1 and v.message_count == 40
    assert v.chat.tg_chat_id == 777 and v.chat.title == "Aiperi"
    assert not (tmp_path / "u.json").exists() and v.upload_path == ""

def test_second_upload_same_chat_new_version(user, tmp_path):
    from reports.tasks import analyze_version
    v1 = make_version(user, tmp_path); analyze_version(str(v1.pk))
    v2 = make_version(user, tmp_path); analyze_version(str(v2.pk))
    v1.refresh_from_db(); v2.refresh_from_db()
    assert v1.chat_id == v2.chat_id and v1.status == v2.status == "done"

def test_export_error(user, tmp_path):
    from reports.tasks import analyze_version
    v = make_version(user, tmp_path, b"garbage"); analyze_version(str(v.pk)); v.refresh_from_db()
    assert v.status == "failed" and v.error_code == "not_json"
    assert not (tmp_path / "u.json").exists()

def test_unexpected_error(user, tmp_path, monkeypatch):
    from reports import tasks
    monkeypatch.setattr(tasks, "run_all", lambda *a, **k: 1 / 0)
    v = make_version(user, tmp_path); tasks.analyze_version(str(v.pk)); v.refresh_from_db()
    assert v.status == "failed" and v.error_code == "internal"
    assert not (tmp_path / "u.json").exists()
```

- [x] **Step 3: FAIL** → **Step 4: Implement** → **Step 5: PASS.**
- [x] **Step 6: Commit** `feat(api): celery analysis task`

---

### Task 5: Версии и чаты (Мои отчёты)

**Files:** Create `reports/serializers.py`; Modify `reports/views.py`, `reports/urls.py`; Test `tests/api/test_reports.py`

**Interfaces:**
- `GET /api/versions/<uuid>` → `{"id", "status", "stage", "error_code", "chat": {"id","title"} | null, "created_at", "message_count", "first_date", "last_date", "data": {...} | null, "share": {"enabled","token","aliases"} | null}`; `data` только при `done`.
- `DELETE /api/versions/<uuid>` → 204. Если у чата не осталось версий — удалить и чат.
- `GET /api/chats` → `[{"id","title","created_at","versions":[{"id","status","created_at","message_count","first_date","last_date"}]}]`, чаты по дате последней версии desc, версии desc. Версии без чата (pending/failed) — не показываются в списке.
- `PATCH /api/chats/<id> {"title"}` (1–200 символов) → 200 чат; `DELETE /api/chats/<id>` → 204.
- Всё только своё: чужое → 404 (фильтрация queryset по `owner=request.user`).

- [ ] **Step 1: Failing tests**

```python
def test_version_detail_and_404_for_other(client_auth, user, other_user):
    from reports.models import ReportVersion
    mine = ReportVersion.objects.create(owner=user, status="done", data={"schema": 1})
    theirs = ReportVersion.objects.create(owner=other_user, status="done", data={"schema": 1})
    assert client_auth.get(f"/api/versions/{mine.pk}").json()["data"] == {"schema": 1}
    assert client_auth.get(f"/api/versions/{theirs.pk}").status_code == 404

def test_pending_has_no_data(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="processing", stage="words")
    j = client_auth.get(f"/api/versions/{v.pk}").json()
    assert j["data"] is None and j["stage"] == "words"

def test_chats_list_rename_delete(client_auth, user):
    from reports.models import Chat, ReportVersion
    c = Chat.objects.create(owner=user, tg_chat_id=1, title="Aiperi")
    v = ReportVersion.objects.create(owner=user, chat=c, status="done")
    assert client_auth.get("/api/chats").json()[0]["versions"][0]["id"] == str(v.pk)
    assert client_auth.patch(f"/api/chats/{c.pk}", {"title": "Зая"}, format="json").json()["title"] == "Зая"
    assert client_auth.delete(f"/api/versions/{v.pk}").status_code == 204
    assert not Chat.objects.filter(pk=c.pk).exists()     # last version deleted -> chat removed
```

- [ ] **Step 2: FAIL** → **Step 3: Implement** (ViewSet-ы или APIView — на выбор исполнителя) → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(api): versions and chats endpoints`

---

### Task 6: Шеринг и публичный отчёт

**Files:** Create `reports/services.py`; Modify `reports/views.py`, `reports/urls.py`; Test `tests/api/test_share.py`

**Interfaces:**
- `PUT /api/versions/<uuid>/share {"enabled": bool, "aliases": {pid: str | null}}` → 200 `{"enabled","token","aliases"}`. Только для `done`, иначе 409 `{"code":"not_ready"}`. Ключи aliases, которых нет среди участников → 400 `{"code":"bad_alias"}`. Строка алиаса 1–40 символов (обрезать пробелы; пустая → 400).
- `GET /api/public/<token>` (AllowAny) → 200 `{"data": ...}` с применёнными алиасами; выключена или нет → 404.
- `reports.services.apply_aliases(data: dict, aliases: dict[str, str | None]) -> dict` — глубокая копия; меняет **только** `meta.participants[].name`: строка → эта строка; `None` → `"#1"`, `"#2"` по порядку участника (фронт переводит `#n` в «Участник n»). `pid`-ключи в секциях не меняются. Публичный ответ дополнительно убирает `meta.chat_id`.

- [ ] **Step 1: Failing tests**

```python
DATA = {"schema": 1, "meta": {"chat_id": 5, "chat_name": "Aiperi",
        "participants": [{"id": "user1", "name": "Akai"}, {"id": "user2", "name": "Aiperi"}]}, "sections": {}}

def test_apply_aliases():
    from reports.services import apply_aliases
    out = apply_aliases(DATA, {"user1": "Я", "user2": None})
    assert [p["name"] for p in out["meta"]["participants"]] == ["Я", "#2"]
    assert DATA["meta"]["participants"][0]["name"] == "Akai"       # original untouched

def test_share_flow(client_auth, client, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    r = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {"user2": "Она"}}, format="json")
    token = r.json()["token"]
    pub = client.get(f"/api/public/{token}").json()["data"]
    assert pub["meta"]["participants"][1]["name"] == "Она" and "chat_id" not in pub["meta"]
    client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": False, "aliases": {}}, format="json")
    assert client.get(f"/api/public/{token}").status_code == 404
    r2 = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {}}, format="json")
    assert r2.json()["token"] == token                               # same token after re-enable

def test_share_validation(client_auth, user):
    from reports.models import ReportVersion
    v = ReportVersion.objects.create(owner=user, status="done", data=DATA)
    r = client_auth.put(f"/api/versions/{v.pk}/share", {"enabled": True, "aliases": {"user9": "x"}}, format="json")
    assert r.status_code == 400 and r.json() == {"code": "bad_alias"}
    p = ReportVersion.objects.create(owner=user, status="processing")
    assert client_auth.put(f"/api/versions/{p.pk}/share", {"enabled": True, "aliases": {}}, format="json").status_code == 409

def test_unknown_token_404(client, db):
    assert client.get("/api/public/00000000-0000-0000-0000-000000000000").status_code == 404
```

- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(api): share links with aliases`

---

### Task 7: Чистильщик файлов

**Files:** Modify `reports/tasks.py`, `config/settings.py` (`CELERY_BEAT_SCHEDULE`); Test `tests/api/test_cleanup.py`

**Interfaces:**
- `reports.tasks.cleanup_uploads() -> int` — удаляет файлы в `UPLOAD_DIR` старше 1 часа (по mtime); версии в `pending|processing` старше 1 часа → `failed`, `error_code="timeout"`. Возвращает число удалённых файлов. Расписание: каждые 15 минут.

- [ ] **Step 1: Failing test**

```python
import os, time
def test_cleanup(settings_tmp_upload, user):
    from reports.tasks import cleanup_uploads
    old = settings_tmp_upload / "old.json"; old.write_text("{}")
    os.utime(old, (time.time() - 7200, time.time() - 7200))
    new = settings_tmp_upload / "new.json"; new.write_text("{}")
    assert cleanup_uploads() == 1 and not old.exists() and new.exists()
```
(`settings_tmp_upload` возвращает `pathlib.Path` каталога.)

- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Full suite** `pytest -q` → all PASS.
- [ ] **Step 6: Commit** `feat(api): periodic upload cleanup`
