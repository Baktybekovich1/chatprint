# Chatprint — План 3: фронтенд Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** React-приложение: лендинг с инструкцией, вход через Google, загрузка и экран обработки, «Мои отчёты», страница отчёта со всеми секциями и графиками, шеринг и публичная страница, карточки для сторис. Три языка.

**Architecture:** Vite + React 18 + TypeScript SPA, отдаётся nginx с того же домена, что и API (`/api/`). Данные — TanStack Query. Отчёт = JSON по контракту §6.3 → набор секций-компонентов, каждый рендерит свои ECharts-графики. Подписи — i18next (ru/en/ky).

**Tech Stack:** React 18, TypeScript 5, Vite 5, react-router-dom 6, @tanstack/react-query 5, i18next + react-i18next + i18next-browser-languagedetector, echarts 5 + echarts-for-react, @react-oauth/google, html-to-image, vitest + @testing-library/react + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-04-chatprint-design.md` (§2, §3, §6.3, §8)

**Зависит от:** План 1 (контракт отчёта, демо-отчёт), План 2 (API).

## Global Constraints

- Все строки интерфейса — только через i18n; три файла `src/locales/{ru,en,ky}.json` с **одинаковым набором ключей**.
- Язык: детектор `localStorage → navigator`, fallback `ru`; переключатель в шапке на всех страницах, включая публичную.
- Коды ошибок API/экспорта (`not_json`, `full_account_export`, `unsupported_chat_type`, `group_not_supported_yet`, `empty_chat`, `too_large`, `busy`, `daily_limit`, `no_file`, `timeout`, `internal`, `invalid_token`, `not_ready`, `bad_alias`) переводятся ключами `errors.<code>`.
- Имя участника `"#n"` в отчёте отображается как `t("report.participant", {n})`.
- Все запросы: `credentials: "same-origin"`, для небезопасных методов заголовок `X-CSRFToken` из cookie `csrftoken`.
- Палитра графиков: два цвета участников, одинаковых во всех графиках (участник 1 / участник 2 по порядку `meta.participants`); выбор цветов — за исполнителем.
- `VITE_GOOGLE_CLIENT_ID` — из env сборки.
- Комментарии в коде — на английском.

## Review Focus

1. **Пустые секции** (нет звонков, реакций, заразных слов) — секция показывает понятную заглушку «Звонков не было», а не пустой график или падение. → тест в Task 7.
2. **Длинные имена и эмодзи в именах** участников — не ломают вёрстку легенд и карточек (обрезка с многоточием). → тест в Task 6.
3. **Обновление страницы во время обработки** — `/processing/:id` продолжает опрос и переходит на отчёт по готовности; при `failed` показывает переведённую ошибку и кнопку «Загрузить другой файл». → тест в Task 4.
4. **Публичная ссылка выключена** → дружелюбная страница «Ссылка больше не работает» + CTA. → тест в Task 8.
5. **Мобильная ширина 360 px** — тепловая карта и календарь прокручиваются горизонтально внутри своей карточки, страница — нет. → ручная проверка в Task 7, Step «visual check».

---

## File Structure

```
frontend/
  package.json  vite.config.ts  tsconfig.json  index.html  .env.example
  src/
    main.tsx  App.tsx  routes.tsx
    i18n.ts   locales/ru.json en.json ky.json
    api/client.ts  api/hooks.ts                 # fetch wrapper + react-query hooks
    auth/GoogleButton.tsx  auth/RequireAuth.tsx  auth/useMe.ts
    components/Layout.tsx  LanguageSwitcher.tsx  Card.tsx  Stat.tsx  EmptyState.tsx  ErrorBox.tsx
    pages/Landing.tsx  Upload.tsx  Processing.tsx  Reports.tsx  ReportPage.tsx  PublicReport.tsx  Demo.tsx  NotFound.tsx
    report/types.ts  report/format.ts  report/people.ts  report/ReportView.tsx  report/chartTheme.ts
    report/sections/Overview.tsx Volume.tsx Initiative.tsx Response.tsx Activity.tsx Night.tsx
                    Words.tsx Contagious.tsx EmojiLaughter.tsx AffectionStyle.tsx Media.tsx
                    Calls.tsx ReactionsReplies.tsx Dynamics.tsx Records.tsx Awards.tsx
    share/SharePanel.tsx  share/StoryCard.tsx  share/exportImage.ts
    test/setup.ts  test/fixtures/report.json
  src/**/*.test.ts(x)
backend/scripts/make_demo_report.py              # writes frontend/src/test/fixtures/report.json and public/demo-report.json
```

---

### Task 1: Каркас, i18n, API-клиент, демо-отчёт

**Files:** все из `package.json`, `vite.config.ts`, `src/main.tsx`, `App.tsx`, `routes.tsx`, `i18n.ts`, `locales/*`, `api/client.ts`, `components/Layout.tsx`, `LanguageSwitcher.tsx`, `test/setup.ts`; `backend/scripts/make_demo_report.py`

**Interfaces:**
- Produces:
  - `api/client.ts`: `class ApiError extends Error { status: number; code: string }`; `api<T>(path: string, init?: RequestInit & { json?: unknown }) -> Promise<T>` — префикс `/api`, JSON-сериализация `json`, CSRF-заголовок для `POST|PUT|PATCH|DELETE`, 204 → `undefined`, не-2xx → `ApiError` с `code` из тела `{"code"}` или `"internal"`. `ensureCsrf(): Promise<void>` — `GET /api/auth/csrf`, если cookie нет.
  - `routes.tsx`: `/`, `/demo`, `/upload`*, `/processing/:id`*, `/reports`*, `/reports/:versionId`*, `/r/:token`, `*` (* — за `RequireAuth`, появится в Task 2).
  - `vite.config.ts`: dev-proxy `/api → http://localhost:8000`.
  - `make_demo_report.py [--messages N] [--export-only]`: по умолчанию строит правдоподобный чат на ~3000 сообщений за 6 месяцев; `--export-only` печатает в stdout сам JSON-экспорт (для нагрузочной проверки в Плане 4) и ничего не анализирует. (смесь ru/ky/en, эмодзи, голосовые, звонки, реакции, реплаи) через `tests/engine/factory`-подобные билдеры, прогоняет `engine.run_all`, пишет JSON в оба пути. Имена участников: «Бакыт» и «Айгуль».

- [x] **Step 1: Failing tests**

```ts
// src/i18n.test.ts
import ru from "./locales/ru.json"; import en from "./locales/en.json"; import ky from "./locales/ky.json";
const keys = (o: any, p = ""): string[] => Object.entries(o).flatMap(([k, v]) =>
  typeof v === "object" ? keys(v, p + k + ".") : [p + k]).sort();
test("locales have identical keys", () => {
  expect(keys(en)).toEqual(keys(ru)); expect(keys(ky)).toEqual(keys(ru));
});

// src/api/client.test.ts
import { api, ApiError } from "./client";
test("sends csrf header and parses error code", async () => {
  document.cookie = "csrftoken=abc";
  const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "busy" }), { status: 429 }));
  vi.stubGlobal("fetch", f);
  await expect(api("/uploads", { method: "POST" })).rejects.toMatchObject({ status: 429, code: "busy" });
  expect(f.mock.calls[0][0]).toBe("/api/uploads");
  expect(f.mock.calls[0][1].headers["X-CSRFToken"]).toBe("abc");
});
```

- [x] **Step 2: Run** `npm test` → FAIL.
- [x] **Step 3: Implement.** Ключи локалей с самого начала разбить на `common.*`, `landing.*`, `upload.*`, `processing.*`, `reports.*`, `report.*` (включая `report.sections.<key>.title`), `share.*`, `errors.*`, `awards.<key>.{title,desc}`. Кыргызский текст — исполнитель пишет черновой перевод, владелец вычитает.
- [x] **Step 4: Run** `npm test` → PASS; `python backend/scripts/make_demo_report.py` → файлы созданы.
- [x] **Step 5: Commit** `feat(web): scaffold, i18n, api client, demo report`

---

### Task 2: Вход через Google

**Files:** `auth/useMe.ts`, `auth/GoogleButton.tsx`, `auth/RequireAuth.tsx`; Modify `Layout.tsx`, `routes.tsx`, `main.tsx` (`GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}`)

**Interfaces:**
- `useMe(): UseQueryResult<Me | null>` — `GET /api/auth/me`, 403 → `null` (не ошибка). `type Me = { id: number; email: string; name: string }`.
- `GoogleButton` — `<GoogleLogin onSuccess={({credential}) => ...}>`: `ensureCsrf()` → `POST /api/auth/google` → invalidate `me` → `navigate(state.from ?? "/upload")`.
- `RequireAuth` — пока `me` грузится: спиннер; `null` → `<Navigate to="/" state={{from: location.pathname, login: true}}>`.
- Layout: справа меню пользователя (имя, «Мои отчёты», «Выйти», «Удалить аккаунт» с подтверждением).

- [ ] **Step 1: Failing test** `RequireAuth.test.tsx`: при `/api/auth/me` → 403 рендер защищённого маршрута редиректит на `/`; при 200 — показывает дочерний элемент.
- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(web): google sign-in`

---

### Task 3: Лендинг и инструкция

**Files:** `pages/Landing.tsx`

- Лендинг: заголовок + слоган, 3–4 «вау»-цифры из демо-отчёта (превью), блок «Как сделать экспорт» — 4 шага (Telegram Desktop → чат → ⋮ → Export chat history → снять галочки медиа → JSON) с местом под скриншоты (`public/howto/1..4.webp`, исполнитель кладёт заглушки), блок «Приватность» (не храним переписку, удаляем сразу, без ИИ), кнопка «Войти через Google» / «Загрузить» (если вошёл), ссылка «Посмотреть пример» → `/demo`.

- [ ] **Step 1: Failing test** `Landing.test.tsx`: неавторизованный видит `GoogleButton`, авторизованный — ссылку на `/upload`; все 4 шага инструкции отрендерены.
- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(web): landing and demo`

---

### Task 4: Загрузка и экран обработки

**Files:** `pages/Upload.tsx`, `pages/Processing.tsx`, `api/hooks.ts` (`useVersion`, `useUpload`)

**Interfaces:**
- `useUpload()` — `XMLHttpRequest` (ради `upload.onprogress`) на `POST /api/uploads` с CSRF; возвращает `{ start(file: File): Promise<string /*version_id*/>, progress: number /*0..1*/ }`.
- `useVersion(id, { poll })` — `GET /api/versions/:id`, `refetchInterval: 2000` пока `status ∈ {pending, processing}`.
- Upload: drag-and-drop + выбор файла; клиентская проверка: расширение `.json`, размер ≤ 500 МБ (иначе `errors.too_large`); после старта → `navigate(/processing/:id)`.
- Processing: 4 этапа (`parse`, `count`, `words`, `charts`) с отметками; `pending` = до первого этапа; `done` → `navigate(/reports/:id, {replace: true})`; `failed` → `ErrorBox` с `errors.<error_code>` + кнопка «Загрузить другой файл».

- [ ] **Step 1: Failing tests** `Processing.test.tsx` (с замоканным `fetch` и fake timers):

```ts
test("polls until done and redirects", async () => { /* responses: processing/words → done; expect navigation to /reports/ID */ });
test("shows translated export error", async () => {
  /* response: {status:"failed", error_code:"full_account_export"}; expect text of t("errors.full_account_export") and the retry button */
});
```
`Upload.test.tsx`: файл 600 МБ (`new File([], "r.json")` + `Object.defineProperty(size)`) → сообщение `errors.too_large`, `fetch` не вызывался.

- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(web): upload and processing`

---

### Task 5: Мои отчёты

**Files:** `pages/Reports.tsx`; Modify `api/hooks.ts` (`useChats`, `useRenameChat`, `useDeleteChat`, `useDeleteVersion`)

- Список карточек чатов: название (редактируется по клику, Enter — сохранить), количество версий, даты периода последней версии, кнопка «Открыть» (последняя `done` версия), раскрывающийся список версий («Загружено 4 дек 2026 · 48 213 сообщений»), удаление версии/чата с подтверждением. Пусто → `EmptyState` с кнопкой «Загрузить переписку».

- [ ] **Step 1: Failing test** `Reports.test.tsx`: рендер двух чатов из мок-ответа; переименование шлёт `PATCH /api/chats/1 {"title":"Зая"}`; пустой список → `EmptyState`.
- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat(web): my reports`

---

### Task 6: Типы отчёта, форматтеры, оболочка отчёта, секции (часть 1)

**Files:** `report/types.ts`, `report/format.ts`, `report/people.ts`, `report/chartTheme.ts`, `report/ReportView.tsx`, `report/sections/{Overview,Volume,Initiative,Response,Activity,Night}.tsx`, `pages/ReportPage.tsx`, `pages/Demo.tsx` (`ReportView mode="demo"` с `public/demo-report.json`, баннер «Это пример»)

**Interfaces:**
- `report/types.ts` — `type Pid = string; type PerPid<T> = Record<Pid, T>; type Top<T = string> = [T, number][]; interface Report { schema: 1; meta: Meta; sections: Sections }` — все секции и поля **точно** по §6.3 спеки (это единственный источник имён полей на фронте).
- `report/format.ts`: `fmtDuration(sec: number | null, t): string` (`45 с`, `3 мин`, `2 ч 5 мин`, `null → "—"`), `fmtNumber(n, lng)` (`Intl.NumberFormat`), `fmtDate(iso, lng)`, `fmtMonth("2024-03", lng)`.
- `report/people.ts`: `usePeople(report): { pid: Pid; name: string; color: string; index: number }[]` — `"#n"` → `t("report.participant", {n})`; имя обрезается до 24 символов с `…` для легенд.
- `ReportView({ report, mode: "owner" | "public" | "demo" })` — шапка (имена, период, число сообщений), оглавление-якоря по секциям, секции по порядку §8.
- Секции и графики (ECharts):
  - **Overview** — радар (`radar`), 4 крупные цифры: сообщений, дней вместе, звонков, «заразных» слов.
  - **Volume** — горизонтальный bar «сообщения / слова / символы» по участникам; pie доли сообщений; цифра средней длины.
  - **Initiative** — bar `started` vs `ended`; цифра double texts с подписью.
  - **Response** — цифры медианы и p90; stacked bar `buckets`; line `by_hour` (24 точки, `null` — разрыв); «самый долгий игнор» с датой.
  - **Activity** — heatmap 7×24 на каждого (переключатель участника или суммарно); calendar heatmap (ECharts `calendar`, по году — переключатель годов); stacked bar по месяцам; цифры: самый активный день, самая длинная серия; хронотип каждого (иконки сова/жаворонок/солнце); line «оба онлайн по часам».
  - **Night** — bar ночных сообщений; два «счётчика»: кто последний перед сном / кто первый утром.

- [x] **Step 1: Failing tests**

```ts
// report/format.test.ts
test("durations", () => {
  expect(fmtDuration(45, t)).toBe("45 с"); expect(fmtDuration(180, t)).toBe("3 мин");
  expect(fmtDuration(7500, t)).toBe("2 ч 5 мин"); expect(fmtDuration(null, t)).toBe("—");
});
// report/people.test.ts
test("hidden and long names", () => {
  const r = { meta: { participants: [{ id: "u1", name: "#1" }, { id: "u2", name: "Очень-очень длинное имя пользователя 🦄" }] } };
  const p = peopleOf(r as any, t);
  expect(p[0].name).toBe("Участник 1"); expect(p[1].name.length).toBeLessThanOrEqual(25); expect(p[1].name.endsWith("…")).toBe(true);
});
// report/ReportView.test.tsx
test("renders all section headings from demo fixture", () => {
  render(<ReportView report={fixture as Report} mode="demo" />);
  for (const k of ["overview","volume","initiative","response","activity","night"])
    expect(screen.getByRole("heading", { name: t(`report.sections.${k}.title`) })).toBeInTheDocument();
});
```
(`echarts-for-react` в jsdom мокается в `test/setup.ts` — рендерит `<div data-testid="chart" />`.) `peopleOf(report, t)` — чистая функция, которую использует хук `usePeople`.

- [x] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [x] **Step 5: Commit** `feat(web): report shell and first sections`

---

### Task 7: Секции (часть 2)

**Files:** `report/sections/{Words,Contagious,EmojiLaughter,AffectionStyle,Media,Calls,ReactionsReplies,Dynamics,Records,Awards}.tsx`; Modify `ReportView.tsx`

- **Words** — два столбца «топ-слова» (bar горизонтальный, топ-15, раскрыть до 50); облако уникальных слов (простая flex-вёрстка с размером шрифта по частоте — без плагина wordcloud); словарный запас; любимые фразы; вопросы; мат-счётчик (скрываемый, с эвфемизмом в заголовке); line «слово во времени» с выпадающим списком слов из `monthly_top`.
- **Contagious** — список карточек «слово: A → B», даты первого употребления, мини-полоска «до/после»; пусто → `EmptyState` «Заразных слов не нашлось — вы говорите каждый по-своему».
- **EmojiLaughter** — топ эмодзи (сетка с числами), bar `laughs` и `made_laugh` («кто смеётся» vs «кто смешит»).
- **AffectionStyle** — карточки love/miss/thanks/sorry/tender по участникам, «первое „люблю“» с датой; стиль — bar с 5 категориями.
- **Media** — сетка иконок с числами (фото, видео, GIF, файлы, локации, опросы, стикеры, ссылки, пересланные); голосовые и кружки — количество + общая длительность; топ-стикеры; топ доменов; топ источников пересылки.
- **Calls** — цифры (всего, общая длительность, средняя, самый долгий); stacked bar outcomes; bar по месяцам; пусто → «Звонков не было».
- **ReactionsReplies** — bar given/received; топ реакций; реплаи made/received; самая длинная ветка.
- **Dynamics** — stacked area «баланс по месяцам» (0–100%); line «скорость ответа по месяцам»; список пауз («18 дней тишины, вернулась Айгуль»); первое сообщение (дата, кто).
- **Records** — плитки рекордов.
- **Awards** — сетка карточек наград (иконка, `awards.<key>.title`, победитель, значение); `winner: null` → «Ничья».

- [x] **Step 1: Failing tests** `ReportView.test.tsx` (дополнить): все 16 заголовков секций из демо-фикстуры; `Calls` с `initiated` нулями → текст `report.calls.empty`; `Contagious` с `[]` → `report.contagious.empty`; `Awards` c `winner: null` → `report.awards.tie`.
- [x] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [x] **Step 5: Visual check** `npm run dev`, открыть `/demo` на ширине 1280 и 360 px: нет горизонтального скролла страницы (heatmap/calendar скроллятся в своей карточке), подписи не налезают, оба цвета участников консистентны во всех графиках. Сделать скриншоты в `docs/screens/` для владельца.
- [x] **Step 6: Commit** `feat(web): remaining report sections`

---

### Task 8: Шеринг, публичная страница, карточки для сторис

**Files:** `share/SharePanel.tsx`, `share/StoryCard.tsx`, `share/exportImage.ts`, `pages/ReportPage.tsx` (подключить панель), `pages/PublicReport.tsx`; Modify `api/hooks.ts` (`useShare`, `usePublicReport`)

**Interfaces:**
- `useShare(versionId)` — мутация `PUT /api/versions/:id/share`.
- `SharePanel({ version })` — переключатель «Ссылка включена», поле с URL `${location.origin}/r/${token}` + «Копировать», для каждого участника: «Показывать как» (input) + чекбокс «Скрыть имя» (→ `null`), кнопка «Сохранить»; предупреждение «Второй участник не давал согласия — подумайте, прежде чем делиться».
- `StoryCard({ report, kind: "summary" | { award: string } })` — DOM-узел 1080×1920 (рендерится вне экрана), бренд Chatprint + слоган; summary: радар + 4 цифры; award: иконка, название награды, победитель, значение.
- `exportImage(node: HTMLElement, filename: string): Promise<void>` — `html-to-image.toPng(node, { pixelRatio: 1 })` → скачивание; на мобильных, если доступно `navigator.canShare({ files })` — `navigator.share`.
- `PublicReport` — `GET /api/public/:token` → `ReportView mode="public"` (без панели шеринга) + CTA «Проанализируй свою переписку» → `/`; 404 → страница `share.link_disabled` + CTA.
- В отчёте владельца: кнопки «Скачать картинку итога» и «Скачать» на каждой карточке награды.

- [ ] **Step 1: Failing tests**

```ts
test("share panel sends aliases with hidden name as null", async () => {
  /* toggle on, set alias "Она" for p2, check "hide" for p1, save → body {"enabled":true,"aliases":{"u1":null,"u2":"Она"}} */
});
test("public page 404 shows link-disabled message", async () => {
  /* fetch → 404; expect t("share.link_disabled") and CTA link to "/" */
});
test("public page has no share panel", async () => { /* 200 → no element with role region name t("share.title") */ });
```

- [ ] **Step 2: FAIL** → **Step 3: Implement** → **Step 4: PASS.**
- [ ] **Step 5: Manual check** — скачать карточку итога и одну награду с `/demo`: PNG 1080×1920, шрифты и эмодзи отрисованы.
- [ ] **Step 6: Full suite** `npm test` → PASS; `npm run build` → без ошибок TypeScript.
- [ ] **Step 7: Commit** `feat(web): sharing, public report, story cards`
