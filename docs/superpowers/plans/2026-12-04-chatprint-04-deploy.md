# Chatprint — План 4: деплой Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Один `docker compose up -d` поднимает весь Chatprint на одном сервере по HTTPS: nginx (React + прокси `/api/`), Django/gunicorn, Celery worker + beat, PostgreSQL, Redis.

**Architecture:** Многоэтапные Dockerfile (фронт собирается в образ nginx; бэкенд — один образ для `web`, `worker`, `beat`). Общий том `uploads` между `web` и `worker`. TLS — certbot на хосте или Let's Encrypt через образ `nginx` + `certbot` (см. Task 3).

**Tech Stack:** Docker, Docker Compose v2, nginx 1.27, gunicorn, PostgreSQL 16, Redis 7.

**Spec:** `docs/superpowers/specs/2026-12-04-chatprint-design.md` (§9)

**Зависит от:** Планы 1–3.

## Global Constraints

- Один домен: фронт на `/`, API на `/api/`. Пока технический домен Timeweb (`*.tw1.ru`), позже свой — меняется только `.env` и сертификат.
- `client_max_body_size 500m`; таймауты прокси для `/api/uploads` ≥ 300 с; `proxy_request_buffering off` для `/api/uploads`.
- Секреты только в `.env` на сервере (в git — `.env.example`).
- Тома: `pgdata`, `redisdata`, `uploads`, `static`. Без тома для медиа (не храним файлы пользователей).
- HTTPS обязателен (Google Sign-In, Secure-cookie).

## Review Focus

1. **Загрузка 500 МБ через nginx** — не обрывается по таймауту и не упирается в лимит тела. → проверка в Task 4.
2. **Worker не видит файл** — путь `UPLOAD_DIR` одинаковый в `web` и `worker` (общий том). → проверка в Task 4.
3. **Перезапуск сервера** — все сервисы `restart: unless-stopped`, миграции применяются при старте `web`. → Task 2.
4. **Потребление памяти worker на большом файле** — `--concurrency=1` и лимит памяти контейнера, чтобы большой анализ не убил базу. → Task 2.
5. **SPA-маршруты** (`/r/<token>`, `/reports/...`) при прямом заходе отдают `index.html`, а не 404 nginx. → Task 4.

---

## File Structure

```
docker-compose.yml
.env.example
backend/Dockerfile
backend/entrypoint.sh            # migrate + collectstatic for web
frontend/Dockerfile              # build -> nginx image
deploy/nginx.conf
deploy/README.md                 # server setup runbook (Russian)
```

---

### Task 1: Образы

**Files:** `backend/Dockerfile`, `backend/entrypoint.sh`, `frontend/Dockerfile`, `deploy/nginx.conf`

- `backend/Dockerfile`: `python:3.12-slim`, `pip install .` (без dev), `useradd app`, `WORKDIR /app`, `ENTRYPOINT ["/app/entrypoint.sh"]`. `entrypoint.sh`: если `$1 == "web"` → `python manage.py migrate --noinput && python manage.py collectstatic --noinput && exec gunicorn config.wsgi -b 0.0.0.0:8000 -w 3 --timeout 300`; `worker` → `exec celery -A config worker -l info --concurrency=1 --max-tasks-per-child=20`; `beat` → `exec celery -A config beat -l info`.
- `frontend/Dockerfile`: stage `node:20-alpine` → `npm ci && npm run build` (ARG `VITE_GOOGLE_CLIENT_ID`); stage `nginx:1.27-alpine` → копирует `dist/` в `/usr/share/nginx/html` и `deploy/nginx.conf`. Build context — корень репозитория.
- `deploy/nginx.conf`:
  - `server_name ${DOMAIN}` (envsubst через `/etc/nginx/templates/*.template` — штатный механизм образа nginx).
  - `location /api/ { proxy_pass http://web:8000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; proxy_read_timeout 300s; }`
  - `location = /api/uploads { client_max_body_size 500m; proxy_request_buffering off; proxy_read_timeout 600s; proxy_send_timeout 600s; proxy_pass http://web:8000; ... }`
  - `location /static/ { alias /static/; }` (Django admin).
  - `location / { try_files $uri /index.html; }`; кэш `assets/*` — 1 год, `index.html` — no-cache.
  - gzip для js/css/json.
- Django: `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`.

- [x] **Step 1:** `docker build -t chatprint-api backend && docker build -t chatprint-web --build-arg VITE_GOOGLE_CLIENT_ID=test -f frontend/Dockerfile .` → оба собираются.
- [x] **Step 2:** `docker run --rm chatprint-api python -c "import engine, django; print('ok')"` → `ok`.
- [x] **Step 3: Commit** `build: docker images and nginx config`

---

### Task 2: docker-compose

**Files:** `docker-compose.yml`, `.env.example`

- Сервисы: `nginx` (образ из `frontend/Dockerfile`, порты `80`, `443`, том `static:/static:ro`, сертификаты `./certs:/etc/nginx/certs:ro`), `web` (`command: web`, тома `uploads:/data/uploads`, `static:/app/staticfiles`), `worker` (`command: worker`, `uploads:/data/uploads`, `mem_limit: 3g`), `beat` (`command: beat`), `db` (`postgres:16-alpine`, `pgdata`, healthcheck `pg_isready`), `redis` (`redis:7-alpine`, `redisdata`). Все — `restart: unless-stopped`, `env_file: .env`; `web`/`worker`/`beat` `depends_on: db (service_healthy), redis`.
- `.env.example`: `DOMAIN=chatprint.tw1.ru`, `SITE_URL=https://chatprint.tw1.ru`, `DJANGO_SECRET_KEY=change-me`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS=chatprint.tw1.ru`, `DATABASE_URL=postgres://chatprint:change-me@db:5432/chatprint`, `POSTGRES_DB/USER/PASSWORD`, `REDIS_URL=redis://redis:6379/0`, `GOOGLE_CLIENT_ID=`, `VITE_GOOGLE_CLIENT_ID=`, `UPLOAD_DIR=/data/uploads`.

- [x] **Step 1:** локально `cp .env.example .env` (DEBUG=1, домен `localhost`, без TLS-блока — отдельный `docker-compose.local.yml` с портом 8080 и http-конфигом) → `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`.
- [x] **Step 2:** `curl -s localhost:8080/api/health` → `{"ok": true}`; `curl -sI localhost:8080/r/abc` → `200` и `text/html`.
- [x] **Step 3:** `docker compose restart` → всё поднялось само, `docker compose ps` — все `running`/`healthy`.
- [x] **Step 4: Commit** `build: docker compose stack`

---

### Task 3: Сервер, домен, TLS, Google OAuth (runbook)

**Files:** `deploy/README.md`

Документ-инструкция на русском (выполняет владелец, исполнитель пишет и проверяет на тестовом сервере, если есть доступ):

1. **Сервер:** VPS (Ubuntu 24.04, ≥ 2 vCPU, ≥ 4 ГБ RAM, ≥ 40 ГБ диска). Установить Docker Engine + compose plugin, открыть 22/80/443 (ufw).
2. **Домен:** проверить, что технический домен Timeweb можно направить на этот VPS (в панели Timeweb Cloud у сервера бывает свой технический домен; DNS-записи у технических доменов редактировать нельзя — если направить не получается, использовать технический домен, который Timeweb выдаёт самому серверу, или купить свой домен). Результат проверки записать в README.
3. **TLS:** `certbot certonly --standalone -d $DOMAIN` (до запуска nginx), сертификаты → `./certs` (symlink на `/etc/letsencrypt/live/$DOMAIN`), cron/systemd-timer на `certbot renew --deploy-hook "docker compose exec nginx nginx -s reload"`.
4. **Google OAuth:** Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application); Authorized JavaScript origins: `https://$DOMAIN` (+ `http://localhost:5173` для разработки); OAuth consent screen — External, название «Chatprint», email поддержки; Client ID → `GOOGLE_CLIENT_ID` и `VITE_GOOGLE_CLIENT_ID` в `.env`.
5. **Запуск:** `git clone`, `cp .env.example .env`, заполнить, `docker compose up -d --build`, `docker compose exec web python manage.py createsuperuser`.
6. **Бэкапы:** ежедневный `pg_dump` в `/var/backups/chatprint` с хранением 7 дней (cron); загрузки не бэкапятся (временные).
7. **Обновление:** `git pull && docker compose up -d --build`.
8. **Свой домен позже:** A-запись на IP сервера → новый сертификат → поменять `DOMAIN`, `SITE_URL`, `DJANGO_ALLOWED_HOSTS` в `.env` → добавить origin в Google OAuth → `docker compose up -d`.

- [x] **Step 1:** Написать README.
- [x] **Step 2: Commit** `docs: deployment runbook`

---

### Task 4: Смоук-тест на сервере

- [ ] **Step 1:** Открыть `https://$DOMAIN` — лендинг на трёх языках, переключатель работает.
- [ ] **Step 2:** Войти через Google → `/upload`.
- [ ] **Step 3:** Загрузить демо-экспорт (сгенерировать большой: `python backend/scripts/make_demo_report.py --export-only --messages 300000 > big.json`, ~150–300 МБ) → прогресс доходит до 100 %, этапы обработки сменяются, открывается отчёт. Проверить `docker compose exec web ls /data/uploads` — файл удалён.
- [ ] **Step 4:** Включить шеринг, открыть ссылку в приватном окне — отчёт виден без входа, имена заменены; выключить — «Ссылка больше не работает».
- [ ] **Step 5:** Прямой заход на `https://$DOMAIN/reports` и `/r/<token>` после F5 — SPA, не 404 nginx.
- [ ] **Step 6:** `docker stats` во время анализа большого файла — worker в пределах лимита, db жива.
- [ ] **Step 7:** Записать результаты в `deploy/README.md` (раздел «Проверено»), commit `docs: smoke test results`.
