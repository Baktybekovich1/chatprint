# Chatprint — инструкции для Claude Code

Сайт, который анализирует JSON-экспорт переписки Telegram и показывает подробную статистику с графиками («Отпечаток вашей переписки»).

## Общение
- Отвечай на русском, коротко, без воды. Владелец — бэкенд-разработчик (Python/Django, PostgreSQL), базовые вещи не объясняй.
- Комментарии в коде — на английском.

## Источники истины
- Дизайн: `docs/superpowers/specs/2026-12-04-chatprint-design.md`. Формат JSON-отчёта (§6.3) — единственный контракт между `engine`, API и фронтом; имена полей не менять без правки спеки.
- Планы (выполнять строго по порядку):
  1. `docs/superpowers/plans/2026-12-04-chatprint-01-engine.md` — анализатор (`backend/engine`)
  2. `docs/superpowers/plans/2026-12-04-chatprint-02-backend.md` — Django API
  3. `docs/superpowers/plans/2026-12-04-chatprint-03-frontend.md` — React
  4. `docs/superpowers/plans/2026-12-04-chatprint-04-deploy.md` — Docker и сервер
- Отмечай выполненные шаги в плане (`- [x]`).

## Жёсткие правила
- TDD: сначала падающий тест, потом код, потом зелёные тесты, потом коммит. Один коммит на задачу (Conventional Commits).
- Текст переписки **никогда** не сохраняется в БД и не попадает в отчёт (кроме слов/фраз/эмодзи в частотных списках). Загруженный файл удаляется в `finally` задачи анализа.
- Пакет `backend/engine` не импортирует Django.
- Без ИИ/LLM-анализа и без внешних сервисов для обработки переписки.
- Все строки UI — через i18n, три локали (ru, en, ky) с одинаковыми ключами.
- Если тест в плане противоречит определению из спеки — прав спек: исправь тест и скажи об этом владельцу.
- Если задача требует решения, которого нет ни в плане, ни в спеке, и оно меняет поведение продукта — остановись и спроси.

## Команды
- Бэкенд: `cd backend && pip install -e '.[dev]' && pytest -q` (медленные: `pytest -m slow`)
- Фронт: `cd frontend && npm ci && npm test && npm run build`
- Весь стек локально: `docker compose up -d --build`

## Стек
Python 3.12, Django 5.1, DRF, Celery + Redis, PostgreSQL 16, ijson, pymorphy3, emoji · React 18 + TS + Vite, TanStack Query, i18next, ECharts, @react-oauth/google · Docker Compose + nginx.
