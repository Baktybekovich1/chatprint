# Chatprint — дизайн

**Дата:** 2026-12-04
**Статус:** утверждён (обсуждение 2026-12-04)
**Слоган:** «Отпечаток вашей переписки» / *Your chat's fingerprint*

Отметка **[решение Claude]** — решение принято мной по поручению владельца («сам решай») или как техническая деталь, не влияющая на продукт. Всё остальное решил владелец.

---

## 1. Суть и зачем

Сайт, который анализирует экспорт переписки Telegram и показывает подробную, красивую, сравнительную статистику с графиками: кто больше пишет, кто начинает разговор, кто быстрее отвечает, у кого какие «заразные» слова и т.д.

- **Для кого:** широкая аудитория, в первую очередь Кыргызстан и СНГ.
- **Цель:** продукт, который распространяется вирусно (ссылки на отчёты, картинки для сторис).
- **Монетизация:** MVP полностью бесплатный; монетизацию решаем после первых пользователей.

### Цели
- Максимально богатый набор анализов и графиков в первом релизе.
- Доверие: переписка не хранится и никуда не передаётся.
- Минимум шагов от входа до отчёта.

### Не-цели (первый релиз)
- ИИ/LLM-анализ (тональность, темы) — отказ.
- Поиск по произвольному слову в переписке — отказ (требует хранить текст).
- WhatsApp и другие мессенджеры — только Telegram.
- Групповые чаты — **второй этап** (см. §11), но модель данных и движок с первого дня поддерживают N участников.
- Монетизация, оплата.

### Анти-цели (провал, даже если «работает»)
- Хранение исходного текста переписки на сервере дольше, чем идёт анализ.
- Публичный доступ к отчёту без явного включения ссылки владельцем.
- Отчёт, который нельзя удалить.

---

## 2. Пользовательский путь

1. Лендинг: что это, пример отчёта, пошаговая инструкция экспорта (Telegram Desktop → чат → ⋮ → Export chat history → снять все медиа → формат **JSON**), кнопка «Войти через Google».
2. Вход через Google — **обязателен** для загрузки.
3. Загрузка `result.json` (drag-and-drop), лимит **500 МБ**, прогресс-бар загрузки. **[решение Claude]**
4. Экран обработки с этапами: «Читаем экспорт → Считаем сообщения → Анализируем слова → Строим графики». Опрос статуса раз в 2 с. **[решение Claude]**
5. Отчёт владельца: все секции + панель «Поделиться».
6. «Мои отчёты»: список чатов («Переписка с Айпери»), внутри — версии (загрузки), переименование, удаление.
7. Публичная ссылка `/r/<token>`: открывается **без входа**, на языке зрителя; внизу CTA «Проанализируй свою переписку».

---

## 3. Языки

- Интерфейс: **ru, en, ky**. Язык определяется по браузеру, есть переключатель, выбор запоминается в localStorage. Отчёт по ссылке показывается на языке **зрителя**. **[решение Claude]**
- В отчёте хранятся только числа, даты, идентификаторы и слова из переписки; все подписи переводятся на фронте.
- Анализ слов работает **без определения языка чата** — по каждому слову отдельно (§6.2).

---

## 4. Приватность и данные

- Исходный файл сохраняется во временный каталог, удаляется в `finally` задачи анализа (успех или ошибка). Плюс периодическая задача-чистильщик удаляет файлы старше 1 часа. **[решение Claude]**
- Храним только агрегаты отчёта (JSON). **Текст сообщений не хранится**, в том числе в «рекордах»: для самого длинного сообщения — длина и дата, без текста. Слова хранятся только в составе частотных списков. **[решение Claude]**
- Отчёты хранятся, пока владелец их не удалит. Удаление аккаунта удаляет всё.
- Шеринг выключен по умолчанию. Владелец включает/выключает ссылку; перед шерингом может **переименовать** участников или **скрыть** имена (тогда «Участник 1», «Участник 2»).
- Без ИИ, без сторонних сервисов анализа.

---

## 5. Вход: формат экспорта Telegram

Поддерживается JSON-экспорт **одного чата** из Telegram Desktop:

```json
{
  "name": "Айпери", "type": "personal_chat", "id": 123456789,
  "messages": [
    {"id": 1, "type": "message", "date": "2024-03-14T21:05:11",
     "from": "Айпери", "from_id": "user123456789",
     "text": "привет" | [ "часть", {"type": "link", "text": "https://..."} ],
     "text_entities": [...],
     "reply_to_message_id": 5, "edited": "2024-03-14T21:06:00",
     "forwarded_from": "Канал", "media_type": "voice_message",
     "duration_seconds": 12, "sticker_emoji": "😂", "photo": "...",
     "file": "...", "location_information": {...}, "poll": {...},
     "reactions": [{"type": "emoji", "emoji": "❤", "count": 1,
                    "recent": [{"from": "Акай", "from_id": "user1", "date": "..."}]}]},
    {"id": 2, "type": "service", "date": "...", "actor": "Акай", "actor_id": "user1",
     "action": "phone_call", "duration_seconds": 120, "discard_reason": "hangup"}
  ]
}
```

- Время берём из поля `date` (локальное время устройства, где делали экспорт) — подходит для «час дня / день недели».
- Участник идентифицируется по `from_id` / `actor_id`; имя — последнее встреченное `from`. Удалённый аккаунт (`from: null`) → имя «Deleted Account».
- `media_type`: `voice_message`, `video_message` (кружок), `sticker`, `animation` (GIF), `video_file`, `audio_file`; `photo` — отдельное поле.
- Звонки — сервисные сообщения `action: "phone_call"` с `duration_seconds` и `discard_reason` (`hangup`, `missed`, `busy`, `disconnect`).
- Парсинг **потоковый** (ijson), чтобы 500 МБ не загружались в память целиком. **[решение Claude]**

### Ошибки разбора (коды для UI, переводятся на фронте)
| Код | Когда |
|---|---|
| `not_json` | файл не JSON / битый |
| `full_account_export` | загружен экспорт всего аккаунта (ключ `chats` в корне) |
| `unsupported_chat_type` | `saved_messages`, `bot_chat`, каналы |
| `group_not_supported_yet` | больше не выдаётся (группы поддерживаются с 2026-12-06, §11); ключ перевода оставлен для старых задач |
| `empty_chat` | меньше 10 сообщений-текстов/медиа |
| `too_large` | файл > 500 МБ (проверяется ещё на nginx и в API) |

---

## 6. Движок анализа

Чистый Python-пакет `engine/` без зависимостей от Django: `parse_export(file) → ParsedChat`, `run_all(ParsedChat) → dict`. Каждый анализ — отдельный модуль с одной функцией. **[решение Claude]**

### 6.1 Константы **[решение Claude]**
| Константа | Значение | Смысл |
|---|---|---|
| `SESSION_GAP` | 6 часов | пауза, после которой начинается новый «разговор» |
| `DAY_START_HOUR` | 5 | «сутки» начинаются в 05:00 (ночь относится к предыдущему дню) |
| `NIGHT_HOURS` | 0–4 | ночные часы |
| `DOUBLE_TEXT_GAP` | 15 минут | повторное сообщение без ответа после такой паузы = double text |
| `LAUGH_WINDOW` | 5 минут | смех в ответ в пределах окна = «рассмешил» |
| `CONTAGION_MIN_DAYS` | 7 дней | минимальный разрыв между первыми употреблениями |
| `CONTAGION_MIN_ORIGIN_USES` | 3 | употреблений автором до первого употребления подхватившим |
| `CONTAGION_MIN_ADOPTER_USES` | 5 | употреблений подхватившим |
| `PAUSE_MIN_DAYS` | 3 дня | минимальная пауза для «пауз и возвращений» |
| `MIN_RESPONSES_FOR_AWARD` | 20 | минимум ответов для награды «спидраннер» |
| `GROUP_MIN_AUTHORS` | 3 | с этого числа авторов отчёт групповой (`meta.kind = "group"`), тип чата не важен |
| `GROUP_SHOWN_LIMIT` | 12 | в групповом отчёте данные по людям — только для самых активных авторов |

### 6.2 Нормализация слов
- Токены: `[^\W\d_]+` (буквы любого алфавита), нижний регистр, длина ≥ 2.
- Есть ң/ө/ү → кыргызское, словоформа как есть.
- Латиница → английское: снять окончания `'s`, `-ing` (если остаток ≥ 3), `-s` (если остаток ≥ 3 и не на `ss`).
- Остальная кириллица → если pymorphy3 знает слово как русское (`word_is_known`) → нормальная форма; иначе словоформа как есть.
- Единый список стоп-слов ru+en+ky (`engine/data/stopwords_{ru,en,ky}.txt`), проверка после нормализации.
- Эмодзи — библиотека `emoji`.

### 6.3 Контракт отчёта (JSON) — его потребляет фронт

`p` — id участника (`from_id`, напр. `"user123"`). Даты — `"YYYY-MM-DD"`, месяцы — `"YYYY-MM"`, моменты — `"YYYY-MM-DDTHH:MM:SS"`. Списки «топ» — массивы пар `[значение, число]`, по убыванию.

```
{
 "schema": 1,
 "meta": {chat_id, chat_name, chat_type, kind: "pair"|"group", participants: [{id, name}],
          participants_total, message_count, first_date, last_date, days_span,
          source: "telegram"|"whatsapp", unavailable: [section keys without data for the source, §13]},
 "sections": {
  "volume":    {messages:{p}, words:{p}, chars:{p}, avg_words:{p:float}, share:{p:float 0..1}},
  "initiative":{sessions_total, started:{p}, ended:{p}, double_texts:{p}},
  "response":  {median_sec:{p}, p90_sec:{p}, count:{p},
                buckets:{p:{"lt1m","1to5m","5to30m","30mto2h","gt2h"}},
                by_hour:{p:[24 × median_sec|null]},
                longest_ignore:{p:{seconds, date}|null}},
  "activity":  {heatmap:{p:[7][24]} (Пн=0), calendar:{date:count}, monthly:{month:{p}},
                busiest_day:{date,count}, longest_streak:{days,start,end},
                chronotype:{p:"owl"|"lark"|"day"}, both_active_by_hour:[24]},
  "night":     {messages:{p}, last_before_sleep:{p}, first_in_morning:{p}},
  "words":     {top:{p:[[w,n]×50]}, unique:{p:[[w,n]×20]}, vocabulary:{p},
                phrases:{p:[[phrase,n]×20]}, questions:{p}, profanity:{p},
                monthly_top:{word:{month:{p}}}},
  "contagious":[{word, origin, adopter, origin_first, adopter_first,
                 origin_uses_before, adopter_uses}] (≤20),
  "emoji":     {total:{p}, top:{p:[[e,n]×15]}},
  "laughter":  {laughs:{p}, made_laugh:{p}},
  "affection": {love:{p}, miss:{p}, thanks:{p}, sorry:{p}, tender:{p}, first_love:{p:date|null}},
  "style":     {caps:{p}, exclaim:{p}, ellipsis:{p}, brackets:{p}, edited:{p}},
  "media":     {voice:{p:{count,seconds}}, video_notes:{p:{count,seconds}}, stickers:{p},
                top_stickers:{p:[[e,n]×5]}, photos:{p}, videos:{p}, gifs:{p}, files:{p},
                locations:{p}, polls:{p}, links:{p}, link_domains:{p:[[d,n]×10]},
                forwarded:{p}, forwarded_sources:{p:[[s,n]×10]}},
  "calls":     {initiated:{p}, outcomes:{p:{completed,missed,busy}}, total_seconds,
                avg_seconds, longest:{seconds,date,by}|null, monthly:{month:count}},
  "reactions": {given:{p}, received:{p}, top:{p:[[e,n]×5]}},
  "replies":   {made:{p}, received:{p}, longest_thread:{length,date}|null},
  "dynamics":  {balance_monthly:{month:{p:share}}, response_monthly:{month:{p:median_sec|null}},
                pauses:[{start,end,days,returned_by}] (≤5), first_message:{date,by}},
  "records":   {longest_session:{start,end,messages,minutes}, longest_message:{p:{words,date}},
                peak_hour:{hour_start,count}},
  "awards":    [{key, winner:p|null, value}],
  "radar":     {axes:[...6], values:{p:[6 × 0..100]}}
 }
}
```

Правила, которые фронт должен знать:
- Секция, для которой нет данных (нет звонков, нет реакций), присутствует с нулями/пустыми списками, не отсутствует.
- `*_sec` — целые секунды; `null` — нет данных.

### 6.4 Определения метрик
- **Разговор (сессия):** последовательность сообщений с паузами < `SESSION_GAP`. `started` — автор первого сообщения сессии, `ended` — последнего.
- **Ответ:** сообщение `p`, следующее сразу за сообщением другого участника в той же сессии; время ответа = разница. `longest_ignore` — максимальная пауза между сообщением другого и следующим сообщением `p` (любая длина), `date` — дата сообщения другого.
- **Double text:** сообщение `p` сразу после своего же с паузой ≥ `DOUBLE_TEXT_GAP`.
- **Хронотип:** доля сообщений в 22:00–04:59 ≥ 0.25 → `owl`; иначе доля в 05:00–09:59 ≥ 0.20 → `lark`; иначе `day`.
- **Оба активны:** для каждого часа суток — число пар (дата, час), где писали все участники.
- **Ночь/утро:** по «суткам» с началом в `DAY_START_HOUR`: автор последнего сообщения суток (`last_before_sleep`) и первого (`first_in_morning`).
- **Заразные слова:** нормализованное не-стоп-слово; origin — кто употребил первым; adopter впервые употребил ≥ `CONTAGION_MIN_DAYS` позже; origin употребил ≥ `CONTAGION_MIN_ORIGIN_USES` раз до этого; adopter всего ≥ `CONTAGION_MIN_ADOPTER_USES`. Сортировка по `adopter_uses`.
- **Уникальные слова:** употреблены `p` ≥ 3 раз и ни разу другими.
- **Фразы:** би- и триграммы нормализованных слов, не состоящие целиком из стоп-слов, встречаются ≥ 3 раз.
- **Смех:** регулярка `LAUGH_RE` (ахах/хаха/хех/хих, `ха{2,}`, lol, lmao, haha, 😂, 🤣, `\){3,}`). `made_laugh[p]` — сколько раз сообщение другого со смехом шло следом за сообщением `p` в пределах `LAUGH_WINDOW`.
- **Нежность и т.п.:** словари в `engine/lexicon.py` (нормализованные формы и префиксы для кыргызского): love — любить/love/сүй*; miss — скучать/miss/сагын*; thanks — спасибо/спс/thanks/thx/рахмат/ракмат; sorry — простить/извинить/sorry/кечир*; tender — зая/зай/солнце/котик/малыш/родной/любимый/жаным/кымбатым/baby/babe/honey. `first_love` — дата первого сообщения `p` со словом из love.
- **Мат:** словарь корней в `lexicon.py`, совпадение по префиксу нормализованного слова.
- **Стиль:** caps — ≥3 букв и все заглавные; exclaim — содержит `!!`; ellipsis — `...` или `…`; brackets — заканчивается на `)` или `(`; edited — есть поле `edited`.
- **Ссылки:** из `text_entities` типа `link`/`text_link`; домен без `www.`.
- **Звонки:** `initiated[p]` — по `actor_id`; outcomes: `hangup`/`disconnect` с duration > 0 → completed, `missed` → missed, `busy` → busy. `total_seconds` и `avg_seconds` — по состоявшимся звонкам (avg = 0, если их нет).
- **Реакции:** given — по `recent[].from_id`; received — сумма `count` на сообщениях `p`.
- **Ветка реплаев:** цепочка по `reply_to_message_id`; длина самой длинной.
- **Паузы:** промежутки ≥ `PAUSE_MIN_DAYS` между соседними сообщениями, топ-5 по длине, `returned_by` — автор сообщения после паузы.
- **Награды:** `chatterbox` (messages), `initiator` (started), `speedrunner` (минимальная медиана ответа при count ≥ 20), `night_owl` (night messages), `voice_king` (voice count), `reply_master` (replies made), `emoji_lord` (emoji total), `laugh_maker` (made_laugh), `sweetheart` (love+tender), `caller` (calls initiated). Ничья или все нули → `winner: null`.
- **Радар:** оси `activity` (messages), `initiative` (started), `speed` (1/median_sec), `emotion` (emoji+laughs+love+tender), `media` (voice+video_notes+photos+stickers), `night` (night messages). Значение = доля участника от суммы по оси × 100 (округление до целого); при сумме 0 — равные доли.

---

## 7. Бэкенд

- Django 5 + DRF, PostgreSQL 16, Redis 7, Celery 5. **[решение Claude: версии]**
- Приложения: `accounts`, `reports`.
- Модели:
  - `User` (кастомный, `google_sub` unique, email, name).
  - `Chat` (owner, `tg_chat_id`, `title`, created_at) — unique (owner, tg_chat_id). Title по умолчанию — имя собеседника.
  - `ReportVersion` (uuid pk, owner, chat nullable до разбора, status `pending|processing|done|failed`, stage `parse|count|words|charts`, error_code, data JSONB, message_count, first_date, last_date, created_at).
  - `ShareLink` (version one-to-one, token uuid, enabled, aliases JSON `{p: "Имя" | null}`; `null` = скрыть).
- API (все под `/api/`, сессия + CSRF):
  - `GET auth/csrf` (ставит cookie), `POST auth/google {credential}`, `POST auth/logout`, `GET auth/me`, `DELETE auth/me`.
  - `POST uploads` (multipart `file`) → `{version_id}`; лимит 500 МБ; не более 1 активной обработки на пользователя и 20 загрузок в сутки **[решение Claude]**.
  - `GET versions/<id>` → статус/этап/ошибка; при `done` — `data`.
  - `DELETE versions/<id>`.
  - `GET chats` → список чатов с версиями (без `data`). `PATCH chats/<id> {title}`, `DELETE chats/<id>`.
  - `PUT versions/<id>/share {enabled, aliases}` → `{token, enabled, aliases}`.
  - `GET public/<token>` (без входа) → `data` с применёнными aliases; 404 если выключена.
- Повторная загрузка того же `tg_chat_id` → новая версия внутри существующего `Chat`.

## 8. Фронтенд

- React 18 + TypeScript + Vite, React Router, TanStack Query, i18next, **Apache ECharts** (`echarts-for-react`), `@react-oauth/google`, `html-to-image` для карточек. **[решение Claude: всё, кроме React]**
- Страницы: `/` (лендинг + инструкция), `/upload`, `/processing/:id`, `/reports` (мои отчёты), `/reports/:versionId` (отчёт владельца + панель шеринга), `/r/:token` (публичный), 404.
- Отчёт — вертикальный скролл секций в порядке: Обзор и радар → Объём → Инициатива → Скорость ответа → Время (тепловая карта, календарь, месяцы, хронотип) → Ночь → Слова → Заразные слова → Эмодзи и смех → Нежность и стиль → Медиа и ссылки → Звонки → Реакции и реплаи → Динамика → Рекорды → Награды.
- Карточки для сторис 1080×1920 PNG: «Итог» (радар + 4 цифры) и по одной на каждую награду.

## 9. Хостинг

- Один сервер, Docker Compose: `nginx` (отдаёт собранный React на `/`, проксирует `/api/` в gunicorn, `client_max_body_size 500m`), `web` (Django/gunicorn), `worker` (Celery), `beat` (Celery beat — чистильщик), `db`, `redis`. Общий том `uploads` между web и worker.
- Домен: пока технический Timeweb `*.tw1.ru` (DNS-записи у него не редактируются, поэтому всё на одном домене); позже свой домен — переключение без изменения кода.
- HTTPS обязателен (Google Sign-In и Secure-cookie).

## 10. Подходы, которые рассматривали

| Подход | Итог |
|---|---|
| Telegram-бот | Отказ: графики только картинками, лимит файлов Bot API 20 МБ |
| Анализ в браузере (без бэкенда) | Отказ: нет качественной морфологии на JS, нет ссылок/аккаунтов |
| **Сайт: Django-анализ + React** | **Выбран**: стек владельца, pymorphy3, ссылки и аккаунты |
| Netlify + отдельный API-домен | Отказ: технический домен не даёт DNS; cookie между доменами блокируются |

## 11. Этап 2 — группы (сделано 2026-12-06)
- **Что считается группой.** Отчёт групповой, если в чате ≥ `GROUP_MIN_AUTHORS` авторов, тип чата не важен; иначе обычный парный отчёт (в том числе для группы, где писали двое).
- **Кого показываем.** `meta.participants` — до `GROUP_SHOWN_LIMIT` авторов по убыванию числа сообщений (при равенстве — по первому появлению); `meta.participants_total` — все авторы. Общие числа (`message_count`, сессии, рекорды) считаются по всем. Во всех словарях по `p` остаются только показанные; записи `contagious` со скрытым участником удаляются; `dynamics.first_message.by` скрытого → `null`. Награды и радар считаются уже по показанным.
- **Заразные слова в группе:** дополнительно подхвативший должен написать ≥ `CONTAGION_GROUP_MIN_PRIOR_MESSAGES` (100) сообщений до первого употребления слова (иначе тихий участник «заражается» любым частым словом), и каждое слово входит в список один раз (с самым активным подхватившим).
- **Секция `interactions`** (только в группе): `{replies: {from: {to: n}}, reactions: {from: {to: n}}}` — кто кому отвечает реплаем и кому ставит реакции (без себя; реакции только от авторов чата).
- **Фронт.** Герой: название чата, число участников, аватары первых пяти. Вместо дуэлей — рейтинг (полосы по убыванию). Раздел «Кто с кем»: самые частые пары и матрица ответов. В группе скрыты пары-специфичные блоки: нежности, звонки, «оба онлайн». Демо группы — `/demo?kind=group`.
- **Не делаем:** тексты популярных сообщений (текст переписки не попадает в отчёт), отчёт по каждому из сотен участников.

## 12. Что оставлено исполнителю
Вёрстка и визуальный стиль (палитра, шрифты), тексты лендинга, формулировки подписей, порядок полей внутри карточек, имена CSS-классов.

## 13. Этап 3 — WhatsApp (2026-12-08)

Вход: экспорт чата WhatsApp «Без медиафайлов» — `.txt` (Android) или `.zip` с `_chat.txt` (iOS). Telegram JSON работает как раньше.

**Движок** (`backend/engine`):
- `engine.parse_export(fp)` остаётся единственной точкой входа и определяет формат по первым байтам: `PK\x03\x04` → zip (WhatsApp; берём единственный `*.txt`, распакованный размер ≤ `MAX_UPLOAD_BYTES`, иначе `too_large`; нет `.txt` → `zip_no_chat`); первый непробельный символ `{` → Telegram; иначе текст WhatsApp. Нераспознанный текст → `not_json` (код оставлен ради совместимости, на фронте текст «формат не распознан»).
- Парсер в `engine/importers/whatsapp.py`, Telegram переезжает в `engine/importers/telegram.py` (`engine/parser.py` реэкспортирует).
- Форматы строк: Android `DD.MM.YYYY, HH:MM - Имя: текст`, iOS `[DD.MM.YYYY, HH:MM:SS] Имя: текст`; разделители даты `. / -`, год 2 или 4 цифры, 12h с AM/PM (в т.ч. узкий пробел U+202F), символы U+200E/U+200F/U+202A-U+202E в начале строк игнорируются. Порядок день/месяц определяется по всему файлу (часть > 12 → это день; иначе по умолчанию день первым). Строка без шапки — продолжение предыдущего сообщения. Строки-шапки без «Имя:» — системные, пропускаются.
- Медиа и служебные плейсхолдеры (ru, en, ky, kk; таблица в `importers/whatsapp_locale.py`): «<Без медиафайлов>/<Media omitted>» → `media="file"` (тип неизвестен), iOS `image/video/audio/sticker/GIF/document omitted` и `<attached: …-PHOTO-…>` → соответствующий тип, «Это сообщение удалено / This message was deleted» → пропуск, «<Это сообщение было изменено>» → `edited=True` (суффикс убирается), «Пропущенный аудиозвонок / Missed voice/video call» → `Call(outcome="missed")`. Ссылки — по регэкспу из текста.
- `ParsedChat.source: "telegram" | "whatsapp"`. Для WhatsApp: id участника = `wa:` + имя; `chat_type="whatsapp"`; `chat_id` = положительный 62-битный int из sha1 отсортированных имён участников; `name` = собеседник (пара) или пусто (группа).
- Отчёт: `meta.source` и `meta.unavailable` — список ключей секций, данных для которых у источника нет (WhatsApp: `reactions`, `replies`; `calls`, если звонков 0). Секции всё равно присутствуют в отчёте (контракт §6.3 не ломается), фронт их скрывает.

**Бэкенд**: `Chat.source` (default `telegram`), уникальность `(owner, source, tg_chat_id)`; файл загрузки сохраняется как `{id}.upload`; `ChatSerializer` отдаёт `source`.

**Фронт**: принимает `.json/.txt/.zip`; инструкция экспорта с вкладками Telegram / WhatsApp; скрывает секции из `meta.unavailable`; новые тексты ошибок (`zip_no_chat`, обновлённый `not_json`) во всех трёх локалях; лендинг упоминает WhatsApp.
