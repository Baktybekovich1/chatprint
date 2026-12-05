# Chatprint: инструкция по развёртыванию

Документ для владельца проекта. Все команды выполняются на VPS (Ubuntu 24.04) под пользователем с `sudo`, если не сказано иное. `$DOMAIN` — домен сайта (например, `chatprint.tw1.ru`).

Состав стека (`docker-compose.yml`): `nginx` (отдаёт собранный фронтенд, проксирует `/api/`, терминирует TLS), `web` (Django + gunicorn), `worker` (Celery, анализ файлов), `beat` (Celery beat, очистка каждые 15 минут), `db` (PostgreSQL 16), `redis`.

## Два compose-файла

`docker-compose.yml` (боевой) запускается на сервере как есть: `docker compose up -d --build`. `docker-compose.local.yml` нужен только для локальной разработки (порт 8080, HTTP, без сертификатов) и сам **не подхватывается**; подключается явно (см. «Локальный запуск»).

## Локальный запуск

```bash
cp .env.example .env
# в .env для локальной работы:
#   DJANGO_DEBUG=1
#   DOMAIN=localhost
#   SITE_URL=http://localhost:8080
#   DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
# или добавьте в локальный .env: COMPOSE_FILE=docker-compose.yml:docker-compose.local.yml
curl -s localhost:8080/api/health     # {"ok": true}
```

Откройте http://localhost:8080. `docker-compose.local.yml` подменяет nginx-конфиг на HTTP-вариант (`deploy/nginx.local.conf`), сертификаты не нужны. Остановить: та же команда с `down` (или просто `docker compose down` при заданном `COMPOSE_FILE`) (тома с данными сохраняются; `down -v` удалит и базу).

## 1. Сервер

- VPS: Ubuntu 24.04, не менее 2 vCPU, 4 ГБ RAM, 40 ГБ диска.
- **Оперативная память.** Пик worker при разборе файла на 300 тысяч сообщений около 0,5 ГБ, на экспорте в 1,5 млн сообщений (270 МБ) около 1 ГБ; для worker задан `mem_limit: 3g`, concurrency = 1 (один анализ за раз). Остальным сервисам (postgres, redis, 3 процесса gunicorn, nginx) нужно ещё около 1 ГБ. 4 ГБ RAM достаточно; на 2 ГБ рискуете получить OOM-kill во время анализа (при необходимости добавьте swap).
- **Диск.** Загруженный файл может быть до 500 МБ. Он лежит в томе `uploads` (`/data/uploads`) только на время анализа и после обработки удаляется; зависшие файлы чистит beat каждые 15 минут. Nginx не буферизует тело запроса на диск (`proxy_request_buffering off`), временные файлы Django тоже пишутся в `UPLOAD_DIR`. Оставляйте запас хотя бы на несколько одновременных загрузок (несколько ГБ свободного места) плюс место под базу и образы Docker.
- Установите Docker Engine и compose plugin по официальной инструкции https://docs.docker.com/engine/install/ubuntu/ (репозиторий Docker, пакеты `docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`). Проверка: `docker --version && docker compose version`.
- Файрвол:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Порты Postgres и Redis наружу не публикуются, это так и должно оставаться. Учтите: Docker сам правит iptables и обходит ufw для опубликованных портов, поэтому не добавляйте `ports:` для `db` и `redis`.

## 2. Домен

Нужно, чтобы `$DOMAIN` указывал на публичный IP этого VPS (A-запись), иначе Let's Encrypt не выдаст сертификат.

Что проверить:

1. В панели Timeweb Cloud откройте сервер и посмотрите, есть ли у него технический домен (вида `xxxxx.tw1.ru` или похожий) и можно ли в панели управления DNS создать для него A-запись на IP сервера (или он уже указывает на него).
2. Проверьте с любой машины: `dig +short $DOMAIN` должен вернуть IP вашего VPS.

Возможные исходы:

- **A. Технический домен указывает на VPS (или запись можно править).** Используем его: `DOMAIN=chatprint.tw1.ru` и т. п. (значение по умолчанию в `.env.example`). Если поддомен под нужным именем создать нельзя, берём тот технический домен, который Timeweb выдал самому серверу.
- **B. DNS-записи технического домена редактировать нельзя и направить его на этот VPS не получается.** Используем технический домен, который Timeweb выдаёт именно этому серверу (он уже ведёт на его IP), либо покупаем свой домен и создаём A-запись на IP сервера (см. раздел «Свой домен позже»).

Результат проверки: ___

## 3. TLS (Let's Encrypt)

Сертификат выпускается certbot на хосте **до** первого запуска nginx (certbot в режиме standalone сам занимает порт 80, поэтому порт должен быть свободен).

```bash
sudo apt install -y certbot
export DOMAIN=chatprint.tw1.ru     # ваш домен
sudo certbot certonly --standalone -d $DOMAIN
```

Сертификаты лягут в `/etc/letsencrypt/live/$DOMAIN/`. Compose монтирует в nginx каталог `./certs` и ожидает там два файла:

```
./certs/fullchain.pem
./certs/privkey.pem
```

**Копируйте файлы, а не делайте symlink.** `/etc/letsencrypt/live/$DOMAIN/*.pem` сами являются ссылками на `../../archive/...`; bind mount Docker не следует за ссылками, ведущими за пределы смонтированного каталога, и nginx увидит битые ссылки. Поэтому:

```bash
cd /path/to/chatprint            # каталог с репозиторием
mkdir -p certs
sudo cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem certs/fullchain.pem
sudo cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem   certs/privkey.pem
sudo chmod 644 certs/fullchain.pem && sudo chmod 640 certs/privkey.pem
```

(Каталог `certs/` в `.gitignore`, в репозиторий не попадёт. Nginx читает ключ от root внутри контейнера, так что права `640` подходят.)

### Автопродление

Certbot ставит свой systemd-timer (`systemctl list-timers | grep certbot`). Нужно, чтобы при продлении сертификат копировался в `./certs`, а nginx его перечитывал. Раз certbot использует standalone (порт 80), на время продления nginx надо остановить. Создайте три скрипта (замените `/path/to/chatprint` и `DOMAIN`):

```bash
sudo tee /etc/letsencrypt/renewal-hooks/pre/chatprint.sh >/dev/null <<'SH'
#!/bin/sh
cd /path/to/chatprint && docker compose stop nginx
SH
sudo tee /etc/letsencrypt/renewal-hooks/deploy/chatprint.sh >/dev/null <<'SH'
#!/bin/sh
D=chatprint.tw1.ru
cp -L /etc/letsencrypt/live/$D/fullchain.pem /path/to/chatprint/certs/fullchain.pem
cp -L /etc/letsencrypt/live/$D/privkey.pem   /path/to/chatprint/certs/privkey.pem
SH
sudo tee /etc/letsencrypt/renewal-hooks/post/chatprint.sh >/dev/null <<'SH'
#!/bin/sh
cd /path/to/chatprint && docker compose up -d nginx
SH
sudo chmod +x /etc/letsencrypt/renewal-hooks/{pre,deploy,post}/chatprint.sh
```

Скрипты pre/post запускаются только когда сертификат реально подлежит продлению. Post-хук запускает nginx заново, и он подхватывает свежие файлы. Если когда-то вы скопируете сертификаты вручную при работающем nginx, достаточно перечитать конфигурацию:

```bash
docker compose exec nginx nginx -s reload
```

Проверка продления без реального выпуска: `sudo certbot renew --dry-run` (nginx на это время будет остановлен хуками и поднят снова).

## 4. Google OAuth

1. https://console.cloud.google.com/ → создайте проект (или выберите существующий).
2. APIs & Services → **OAuth consent screen**: User type **External**; название приложения «Chatprint»; email поддержки (ваш); контакт разработчика; сохранить. Статус публикации «Testing» ограничивает вход списком тестовых пользователей; чтобы вход был у всех, нажмите «Publish app» (для базовых scope `openid email profile` проверка Google не нужна).
3. APIs & Services → **Credentials** → Create credentials → **OAuth client ID** → Application type **Web application**.
4. **Authorized JavaScript origins:** `https://$DOMAIN` (и для разработки `http://localhost:5173`). Redirect URI не нужен: используется вход через Google Identity Services на клиенте.
5. Скопируйте **Client ID** и впишите в `.env` в обе переменные: `GOOGLE_CLIENT_ID` (бэкенд проверяет токен) и `VITE_GOOGLE_CLIENT_ID` (фронтенд), значения одинаковые.

`VITE_GOOGLE_CLIENT_ID` вшивается во фронтенд **на этапе сборки** образа nginx. После любого изменения этой переменной пересоберите образ nginx:

```bash
docker compose up -d --build nginx
```

Один лишь `restart` не поможет.

## 5. Запуск

```bash
git clone <URL репозитория> chatprint && cd chatprint
cp .env.example .env
```

Заполните `.env` (все значения без кавычек):

| Переменная | Значение |
|---|---|
| `DOMAIN` | ваш домен, без `https://` |
| `SITE_URL` | `https://$DOMAIN` (используется для CSRF_TRUSTED_ORIGINS, схема обязательна) |
| `DJANGO_SECRET_KEY` | случайная строка: `python3 -c "import secrets; print(secrets.token_urlsafe(64))"` |
| `DJANGO_DEBUG` | `0` |
| `DJANGO_ALLOWED_HOSTS` | `$DOMAIN` (через запятую, если несколько) |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | имя базы, пользователь, пароль. Пароль сгенерируйте: `openssl rand -hex 24` (hex безопасен для URL) |
| `DATABASE_URL` | `postgres://POSTGRES_USER:POSTGRES_PASSWORD@db:5432/POSTGRES_DB`, значения должны совпадать с `POSTGRES_*` |
| `REDIS_URL` | `redis://redis:6379/0` (менять не нужно) |
| `GOOGLE_CLIENT_ID` и `VITE_GOOGLE_CLIENT_ID` | один и тот же Client ID из раздела 4 |
| `UPLOAD_DIR` | `/data/uploads` (менять не нужно) |

Пароль Postgres задаётся только при первом создании тома `pgdata`; смена `POSTGRES_PASSWORD` позже не изменит пароль в уже созданной базе.

Затем (сертификаты из раздела 3 уже должны лежать в `./certs`):

```bash
docker compose up -d --build
docker compose ps          # все сервисы Up, db и web healthy
curl https://$DOMAIN/api/health                  # {"ok": true}
```

Миграции применяются автоматически при старте `web`. Команда `createsuperuser` не нужна: Django admin в проекте не подключён, учётные записи создаются через вход Google.

### Логи

```bash
docker compose logs -f web worker       # приложение и анализ
docker compose logs -f nginx            # запросы (тела запросов не логируются)
docker compose logs --tail=100 beat db
```

## 6. Бэкапы

Бэкапится только база (отчёты и пользователи). Загрузки временные и не бэкапятся.

```bash
sudo mkdir -p /var/backups/chatprint
sudo tee /usr/local/bin/chatprint-backup.sh >/dev/null <<'SH'
#!/bin/sh
set -e
cd /path/to/chatprint
# Переменные читаем из контейнера db: не нужно source-ить .env
# (значения с пробелами, $ или # ломают `. ./.env`).
OUT=/var/backups/chatprint/chatprint-$(date +%F).sql.gz
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" --clean --if-exists "$POSTGRES_DB"' | gzip > "$OUT"
find /var/backups/chatprint -name 'chatprint-*.sql.gz' -mtime +7 -delete
SH
sudo chmod +x /usr/local/bin/chatprint-backup.sh
```

(Если всё же нужен `.env` в shell, используйте `set -a; . ./.env; set +a` и только если в значениях нет пробелов и спецсимволов. Надёжнее читать переменные через `docker compose exec db env`.)

Cron (`sudo crontab -e`, ежедневно в 03:15):

```
15 3 * * * /usr/local/bin/chatprint-backup.sh
```

Хранение 7 дней обеспечивает строка с `find ... -mtime +7 -delete`. Проверьте вручную один раз: `sudo /usr/local/bin/chatprint-backup.sh && ls -lh /var/backups/chatprint`.

Восстановление: дамп сделан с `--clean --if-exists`, поэтому его можно лить и в работающую базу (объекты пересоздаются), и в пустую. Значения `POSTGRES_USER`/`POSTGRES_DB` берём из контейнера, а не вписываем вручную:

```bash
gunzip -c /var/backups/chatprint/chatprint-YYYY-MM-DD.sql.gz | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Дамп, снятый без `--clean`, лейте только в пустую базу (`docker compose exec db sh -c 'dropdb -U "$POSTGRES_USER" "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"'` при остановленных `web worker beat`), иначе будут ошибки «already exists» и дубли данных.

Хорошо бы периодически копировать каталог бэкапов за пределы сервера.

## 7. Обновление

```bash
cd /path/to/chatprint
git pull
docker compose up -d --build
docker compose ps
curl https://$DOMAIN/api/health
```

Миграции выполнит `web` при старте. Если менялись только фронтенд или `VITE_*`, достаточно пересобрать `nginx`. Во время анализа лучше не обновлять: перезапуск `worker` прервёт текущую задачу.

## Сервер с общим прокси

Если на сервере уже работает reverse proxy (nginx в контейнере `proxy`, занимает 80/443 и ведёт чужие сайты), Chatprint ставится как дополнительный сайт, а не вместо него. Так развёрнут chatprint.makalabox.com на сервере 5.59.233.66. Боевой `deploy/nginx.conf` и `./certs` при этом не используются.

1. **Override-файл.** `deploy/docker-compose.shared-proxy.yml`: nginx Chatprint не публикует порты на хосте, использует HTTP-конфиг `deploy/nginx.inner.conf` (как `nginx.local.conf`, но берёт схему из `X-Forwarded-Proto` внешнего прокси, доверяет `X-Forwarded-For` из docker-сетей через `set_real_ip_from` + `real_ip_header`; HSTS добавляет внешний прокси) и подключается к внешней сети `chatprint_edge` с алиасом `chatprint-nginx`. Лимиты памяти: worker 1 ГБ (concurrency 1), web 400 МБ, beat 200 МБ, db 300 МБ, redis 100 МБ, nginx 64 МБ. Число процессов gunicorn задаётся `GUNICORN_WORKERS` (по умолчанию 3).
2. **Сеть:** `docker network create chatprint_edge`.
3. **`.env`** (обычные значения из раздела 5, плюс):

   ```
   COMPOSE_FILE=docker-compose.yml:deploy/docker-compose.shared-proxy.yml
   GUNICORN_WORKERS=2
   ```

   Затем `docker compose up -d --build`. `GOOGLE_CLIENT_ID` и `VITE_GOOGLE_CLIENT_ID` можно оставить пустыми: кнопка входа будет неактивна; после получения Client ID впишите его и выполните `docker compose up -d --build` (фронтенд собирается с ним).
4. **Подключение прокси к сети.** Перед правкой сделайте копии файлов (`cp f f.bak-$(date +%s)`). В compose внешнего прокси добавлена сеть `chatprint_edge` (external) в `networks` сервиса и в корневой раздел, чтобы она переживала пересоздание контейнера; для уже запущенного контейнера: `docker network connect chatprint_edge proxy`.
5. **Сертификат.** Домен добавлен в `server_name` порта 80 в `nginx.conf` прокси; `nginx -t`, `nginx -s reload`; затем `certbot certonly --webroot -w /root/backend/proxy/www -d chatprint.makalabox.com`. В `/etc/letsencrypt/renewal-hooks/deploy/copy-certs.sh` добавлен блок копирования `live/chatprint.makalabox.com/*.pem` в `proxy/ssl/`.
6. **Server-блок 443** в `nginx.conf` прокси: переменный upstream `set $upstream_chatprint chatprint-nginx:80;` (резолвится через docker DNS), HSTS, `X-Forwarded-Proto https`, а для `location = /api/uploads` ещё `client_max_body_size 500m`, `proxy_request_buffering off`, таймауты 600 с.
7. **Проверка:** `docker exec proxy wget -qO- --header 'Host: chatprint.makalabox.com' http://chatprint-nginx/api/health`, затем `curl https://chatprint.makalabox.com/api/health`. Всегда делайте `docker exec proxy nginx -t` перед `nginx -s reload`.
8. **Память.** Пик worker около 1 ГБ на экспорте в 1,5 млн сообщений, около 0,5 ГБ на 300 тысячах; лимит worker 1 ГБ рассчитан на файлы такого размера. Если анализ упирается в лимит, увеличьте `mem_limit` у worker (при наличии свободной памяти на сервере).

## 8. Свой домен позже

1. Создайте у регистратора A-запись нового домена на IP сервера, дождитесь `dig +short новый.домен`.
2. Выпустите сертификат: остановите nginx (`docker compose stop nginx`), затем `sudo certbot certonly --standalone -d новый.домен`, скопируйте `fullchain.pem` и `privkey.pem` в `./certs` (как в разделе 3). Поправьте `D=` в deploy-хуке.
3. В `.env` поменяйте `DOMAIN`, `SITE_URL` и `DJANGO_ALLOWED_HOSTS`.
4. В Google Cloud Console добавьте `https://новый.домен` в Authorized JavaScript origins.
5. `docker compose up -d --build` (`DOMAIN` подставляется в nginx-конфиг при старте контейнера).

## Чек-лист смоук-теста

Выполняется на сервере после первого запуска и после крупных изменений. Результаты запишите в раздел «Проверено» ниже.

- [ ] **1.** Открыть `https://$DOMAIN`: лендинг на трёх языках, переключатель языка работает.
- [ ] **2.** Войти через Google, после входа открывается `/upload`.
- [ ] **3.** Сгенерировать большой экспорт и загрузить его (~150–300 МБ): `python backend/scripts/make_demo_report.py --export-only --messages 300000 > big.json`. Прогресс доходит до 100 %, этапы обработки сменяются, открывается отчёт. Затем `docker compose exec web ls /data/uploads`: файл удалён.
- [ ] **4.** Включить шеринг, открыть ссылку в приватном окне: отчёт виден без входа, имена заменены. Выключить шеринг: «Ссылка больше не работает».
- [ ] **5.** Прямой заход и F5 на `https://$DOMAIN/reports` и `https://$DOMAIN/r/<token>`: открывается SPA, а не 404 nginx.
- [ ] **6.** `docker stats` во время анализа большого файла: worker в пределах лимита (3 ГБ), db жива.
- [ ] **7.** `curl https://$DOMAIN/api/health` возвращает `{"ok": true}`; `curl -sI http://$DOMAIN` отдаёт редирект 301 на https; в ответе https есть заголовок `Strict-Transport-Security`.

## Проверено

Заполняется владельцем по итогам смоук-теста (дата, домен, результат по пунктам, замечания): ___
