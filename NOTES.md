# Notes

## Feature 1

### Prompt

Створи сторінку-каталог з картками серіалів.
Дані бери з TVmaze API.
Документація API: https://www.tvmaze.com/api.
Стек: Vite + React і Tailwind CSS.
Готово, коли після відкриття сторінки видно 20 карток серіалів. При сповільненні мережі та перезавантаженні сторінки до появи карток видно індикатор завантаження. Якщо заблокувати запит до API і перезавантажити сторінку, видно повідомлення про помилку.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

- Пояснити простими словами, для чого потрібна тимчасова папка, які файли з неї буде скопійовано в корінь репозиторію і що буде з папкою після копіювання.
- Підтвердити, що наявний файл NOTES.md залишиться на місці й не буде перезаписаний під час копіювання.
- Через ці запитання в крок 2 плану додано деталі: перелік файлів для копіювання, перевірку перед копіюванням, копіювання без перезапису (`cp -Rn`), перевірку `git status` і видалення тимчасової папки.

### Питання та відповіді

1. Питання: Які 20 серіалів показувати? (TVmaze /shows?page=0 повертає до 250 серіалів, відсортованих за id.)
   Відповідь: Топ-20 за рейтингом: один запит до /shows?page=0, сортування за rating.average, перші 20.
2. Питання: Що має бути на картці серіалу?
   Відповідь: Стандартний набір: постер, назва, рейтинг, жанри, рік прем'єри, посилання на серіал на TVmaze.
3. Питання: Якою мовою писати видимий текст інтерфейсу (заголовок, текст завантаження, повідомлення про помилку)?
   Відповідь: Українською.
4. Питання: Яку мову і тести використати для проєкту Vite + React?
   Відповідь: TypeScript + Vitest: шаблон react-ts і тести Vitest + Testing Library для станів завантаження, успіху (20 карток) і помилки.

### Plan

#### Plan: TV series catalog (Feature 1)

##### Context

The repo has only `NOTES.md`. The goal is a catalog page with 20 TV show cards from the TVmaze API. Stack: Vite + React + Tailwind CSS. The page must show a loading indicator while the request runs and an error message when the request fails.

Decisions from the questions:
- Shows: top 20 by `rating.average` from one request to `https://api.tvmaze.com/shows?page=0`.
- Card: poster, name, rating, genres, premiere year, link to the show on TVmaze.
- UI text: Ukrainian.
- Code: TypeScript + Vitest tests.

API facts (from https://www.tvmaze.com/api): no API key; CORS enabled; up to 250 shows per page; rate limit 20 calls / 10 s; data is CC BY-SA 4.0, a link back to TVmaze is enough attribution.

##### Steps

###### 1. NOTES.md
Add section `## Feature 1` with `### Prompt` (prompt verbatim), `### Plan changes` (Ukrainian list or `None`), `### Plan` (this plan, every heading three levels lower).

###### 2. Scaffold
- Run `npm create vite@latest` with template `react-ts` in a new temporary folder in the session scratchpad (outside the repo). Reason: the CLI asks interactive questions when the target folder is not empty (the repo has `NOTES.md` and `.git`).
- Before copying, list the generated files and confirm that none is named `NOTES.md` or `.git`.
- Copy to the repo root with `cp -Rn` (no-clobber: an existing file is never overwritten): `index.html`, `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.gitignore`, `public/`, `src/`. Do not copy the template `README.md`.
- `NOTES.md` and `.git` stay unchanged by the copy. Check with `git status` that `NOTES.md` is not modified.
- Delete the temporary folder after the copy.
- The template `.gitignore` excludes `node_modules` and `dist`.
- Remove the Vite demo content (counter, logos, `App.css`).

###### 3. Tailwind CSS v4
- Dev dependencies: `tailwindcss`, `@tailwindcss/vite`.
- Add the plugin to `vite.config.ts`. `src/index.css` contains `@import "tailwindcss";`.

###### 4. Code
- `src/api/tvmaze.ts`
  - `Show` type (only the used fields: `id`, `name`, `url`, `genres`, `premiered`, `rating.average`, `image`).
  - `selectTopRated(shows, 20)`: drop shows without rating, sort by rating descending, take 20. Pure function.
  - `fetchTopShows(signal)`: GET `/shows?page=0`; throw an error when `!res.ok`; return `selectTopRated(...)`.
- `src/hooks/useTopShows.ts`: state `{ status: 'loading' | 'success' | 'error', shows, error }`. `AbortController` in `useEffect` so React StrictMode double-run does not set state twice or report an abort as an error.
- `src/components/ShowCard.tsx`: poster `image.medium` (grey placeholder with text when `image` is null), name, rating ★, genres, year from `premiered`, link `url` with `target="_blank" rel="noopener noreferrer"`.
- `src/components/LoadingIndicator.tsx`: spinner + text «Завантаження серіалів…», `role="status"`.
- `src/components/ErrorMessage.tsx`: «Не вдалося завантажити серіали. Спробуйте оновити сторінку.», `role="alert"`.
- `src/App.tsx`: heading «Каталог серіалів», responsive grid (1–5 columns), footer «Дані: TVmaze (CC BY-SA 4.0)» with a link to tvmaze.com.
- `index.html`: `lang="uk"`, title «Каталог серіалів».

###### 5. Tests (Vitest)
- Dev dependencies: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.
- `test` config in `vite.config.ts` (environment `jsdom`, setup file), script `"test": "vitest run"`.
- `src/api/tvmaze.test.ts`: `selectTopRated` drops null ratings, sorts, limits to 20.
- `src/App.test.tsx` with mocked `fetch`:
  - loading indicator is visible before the response;
  - 25 mock shows → exactly 20 cards;
  - `fetch` rejects or returns 500 → error message is visible.

##### Verification

1. `npm run lint`, `npm run build`, `npm test`.
2. Start `npm run dev` in the background. Open the page in Chrome with Claude in Chrome.
3. Success: screenshot; count cards with a DOM query (expect 20); read console messages.
4. Loading: reload and take a screenshot at once; check for `role="status"`. The extension may not be able to throttle the network. If not, I report this as not checked in the browser and give manual DevTools steps (Network → Slow 3G → reload).
5. Error: the extension may not be able to block a request. If not, I report this as not checked in the browser and give manual steps (DevTools → Network → right click the request → Block request URL → reload). The unit tests cover both states.
6. Report: what I checked, what I saw, what I did not check, and any console errors verbatim.

No commit unless you ask.

### Code review

#### Рев'ю 1

- Рейтинг з `aria-label` на `<span>` екранні читачі можуть пропустити. Рішення: виправити.
- Причина помилки завантаження не пишеться в консоль. Рішення: виправити.
- Немає тесту для скасованого запиту. Рішення: виправити.

#### Рев'ю 2

- Рейтинг у форматі «8.5» замість «8,5». Рішення: виправити.
- Відповідь API не перевіряється на масив. Рішення: виправити.
- Порожній результат без пояснення. Рішення: виправити.
- Індикатор завантаження може не озвучуватися. Рішення: виправити.

#### Рев'ю 3

- Один запис з неочікуваними полями ламає сторінку (important). Рішення: виправити.
- Немає озвучення після завантаження. Рішення: не помилка.
- Назва серіалу звучить двічі. Рішення: виправити.
- `role="alert"` може не прозвучати. Рішення: не помилка.
- Тест 20 карток не перевіряє порядок. Рішення: виправити.
- Постери першого рядка завантажуються ліниво. Рішення: не помилка.

#### Рев'ю 4

- Адреса постера не перевіряється. Рішення: виправити.
- Однакові `id` дають однакові ключі React. Рішення: не виправляти.
- Формат `premiered` не перевіряється. Рішення: виправити.
- Немає озвучення після завантаження. Рішення: не виправляти.
- У `.then` немає перевірки скасування. Рішення: не виправляти.
- Перевірка URL залежить від регістру. Рішення: виправити.

#### Рев'ю 5

- Рейтинг поза межами 0–10, «0x10» стає 16. Рішення: виправити.
- `image.original` не перевіряється. Рішення: виправити.
- Адреси `http://` дають змішаний вміст. Рішення: не виправляти.
- Немає озвучення після завантаження. Рішення: не виправляти.
- Немає тайм-ауту запиту. Рішення: виправити, 15 секунд.
- Однакові `id`. Рішення: не виправляти.

#### Рев'ю 6

- `AbortSignal.any` немає в частині підтримуваних браузерів (important). Рішення: виправити.
- Немає озвучення після завантаження. Рішення: не виправляти.

#### Рев'ю 7

- Однакові `id` (important). Рішення: не виправляти.
- У стані лишаються неперевірені поля. Рішення: виправити.
- Топ-20 лише з першої сторінки. Рішення: не виправляти.
- «Серіалів не знайдено.» звучить двічі. Рішення: виправити.
- `role="alert"`. Рішення: не виправляти.
- Адреси `http://`. Рішення: не виправляти.

#### Рев'ю 8

- Однакові `id`, немає озвучення після завантаження, адреси `http://`. Рішення: не виправляти.

### After review

- Виправити знахідки 1, 2 і 4 рев'ю 1.
- Виправити знахідки 1, 2, 3 і 4 рев'ю 2.
- Виправити знахідки 1, 3 і 5 рев'ю 3.
- Пояснити, чи виправлення прибирають причину, чи лише ховають симптом.
- Додати `console.warn` і перевірку `id`, `name`, `url`.
- Додати перевірку `rating.average`.
- Переробити рейтинг «8.5», щоб серіал показувався за рейтингом.
- Виправити знахідки 1, 3 і 6 рев'ю 4.
- Виправити знахідки 1, 2 і 5 рев'ю 5.
- Виправити знахідку 1 рев'ю 6.
- Пояснити, чи виправлення прибирає причину, чи лише ховає симптом.
- Виправити знахідки 4 і 2 рев'ю 7.

### Browser check

- Відкрив http://localhost:5173/ — побачив заголовок «Каталог серіалів» і картки серіалів.
- Порахував картки на сторінці — 20 карток, без індикатора завантаження і без повідомлення про помилку.
- Відкрив консоль — помилок немає.
- Перезавантажив сторінку — запит `shows?page=0` відповів 200, помилок у консолі немає.

## Feature 2

### Prompt

Додай над каталогом поле пошуку за назвою серіалу. Шукай серіали через TVmaze API. Додай функцію пошуку до наявного файлу src/api/tvmaze.ts.

Коли нічого не знайдено, покажи повідомлення «Серіалів не знайдено». Коли поле пошуку порожнє, покажи початкові 20 карток.

Готово, коли після введення «Breaking Bad» у каталозі видно картку серіалу «Breaking Bad» та інші відповідні результати, якщо вони є. Введи «zzzxq12345» і перевір, що карток немає та видно повідомлення «Серіалів не знайдено». Очисть поле пошуку й перевір, що знову видно початкові 20 карток.

Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 2» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

- Записати питання та відповіді українською.
- Після рев'ю: збільшити паузу пошуку з 300 до 500 мс, щоб одна вкладка не перевищувала ліміт TVmaze (20 запитів за 10 секунд).
- Після рев'ю: оновити план, щоб він збігався з кодом. Оновлено також опис виправлень, зроблених після рев'ю: окремий текст помилки пошуку, кнопка «Спробувати ще раз», повтор запиту після HTTP 429, озвучення кількості знайдених серіалів, скидання старого результату після зміни запиту.

### Plan

#### Plan: Search by show name (Feature 2)

##### Context

The catalog shows 20 top-rated shows from `GET /shows?page=0`. The user wants a search field above the catalog that finds shows by name through the TVmaze API (`GET /search/shows?q=…`, returns up to 10 `{ score, show }` items). Empty field → the initial 20 cards. No match → «Серіалів не знайдено».

##### Питання та відповіді

1. Питання: Пошук TVmaze (/search/shows) повертає до 10 серіалів, і частина з них не має рейтингу. Зараз картка завжди показує рейтинг, а серіали без рейтингу в каталог не потрапляють. Що робити з результатами пошуку без рейтингу?
   Відповідь: Показати. На картці без рейтингу замість числа писати «Немає рейтингу». Початкові 20 карток не змінюються.
2. Питання: Коли запускати пошук?
   Відповідь: Під час введення. Запит іде автоматично через 500 мс після останнього натискання клавіші. Кнопки пошуку немає. (Спочатку було 300 мс; змінено після рев'ю.)
3. Питання: У якому порядку показувати результати пошуку?
   Відповідь: Як у TVmaze: за відповідністю запиту, найточніший збіг перший.

##### Steps

###### 1. NOTES.md

Append a `## Feature 2` section after Feature 1 with `### Prompt` (the prompt unchanged), `### Plan changes` (in Ukrainian, or `None`), `### Plan` (this plan, headings shifted three levels down: `#` → `####`, `##` → `#####`, `###` → `######`).

###### 2. `src/api/tvmaze.ts`

- Move the timeout + caller-signal logic from `fetchTopShows` into a private helper `fetchJsonArray(url, signal, timeoutMs, what)`: fetch, check `response.ok`, parse JSON, check it is an array, clear the timer in `finally`. `fetchTopShows` keeps its error messages.
- On HTTP 429 `fetchJsonArray` waits 3 seconds and repeats the request, at most 2 times. An abort or the 15-second timeout stops the wait. This applies to both the search and the top shows.
- Add `SEARCH_URL = 'https://api.tvmaze.com/search/shows'`.
- Add `searchShows(query, signal?, timeoutMs = FETCH_TIMEOUT_MS): Promise<Show[]>`:
  - URL: `${SEARCH_URL}?q=${encodeURIComponent(query.trim())}`.
  - Non-array response → `Error('TVmaze returned unexpected data: expected an array of search results')`.
  - Each item: if it is an object, `normalizeShow(item.show)`; else `console.warn` and skip. Reuses the existing `normalizeShow` checks.
  - No sort, no limit: TVmaze order is kept.

###### 3. `src/components/ShowCard.tsx`

- Prop type `Show` instead of `RatedShow`.
- `rating.average === null` → show «Немає рейтингу» instead of `Рейтинг ★ 8,5`. Rated cards stay unchanged.

###### 4. New hook `src/hooks/useShowSearch.ts`

- Input: the raw query. Output: `{ search, retry }`. `search` is `{ status: 'idle' } | loading | success(shows: Show[]) | error`, like `TopShowsState` plus `idle`. `retry()` repeats the search for the same query.
- Trimmed query empty → `idle`, no request.
- Otherwise: return `loading` at once, start a 500 ms timer (`SEARCH_DEBOUNCE_MS`; at most about 20 requests per 10 seconds, the TVmaze limit), then `searchShows` with an `AbortController`. Cleanup clears the timer and aborts, so an old response never replaces a newer one.
- A changed query drops the stored result, so returning to an earlier query shows `loading`, not the old result or error.
- Errors: ignore aborts; else `console.error('Failed to search TV shows:', error)` and set `error`.

###### 5. `src/App.tsx`

- `const [query, setQuery] = useState('')`, `useTopShows()` stays as is (its data stays in memory, so clearing the field shows the 20 cards again without a new request), `const { search, retry } = useShowSearch(query)`.
- Above the catalog, under the `<h1>`: `<label>` (sr-only, «Пошук серіалу за назвою») + `<input type="search">` with placeholder «Назва серіалу», Tailwind styles like the cards.
- `const state = search.status === 'idle' ? topShows : search`. The existing render branches and live region text use `state`: loading → `LoadingIndicator`, error → `ErrorMessage`, empty → `EmptyState` («Серіалів не знайдено.»), else the card grid.
- Search error → `ErrorMessage` with its own text «Не вдалося виконати пошук.» and a «Спробувати ще раз» button. The button calls `retry` and moves the focus to the search field.
- Search success with results → the live region says «Знайдено серіалів: N».

###### 6. `src/components/ErrorMessage.tsx`

- Optional props `message` (default: the Feature 1 text) and `onRetry` (shows the «Спробувати ще раз» button).

###### 7. Tests

- `src/api/tvmaze.test.ts` — `searchShows`: encodes and trims the query in the URL; unwraps `.show` and keeps the API order; keeps unrated shows; skips and warns on bad items; non-array JSON → error; HTTP 500 → error; HTTP 429 → pause and repeat, error after 2 repeats, no repeat after an abort.
- `src/App.test.tsx` — fetch mock answers by URL: typing «Breaking Bad» shows the search cards in API order and hides the top 20; no match shows «Серіалів не знайдено.» and no list; clearing the field shows the same 20 cards and makes no new `/shows` request; an unrated result shows «Немає рейтингу»; a search error shows the alert; the retry button repeats the same query; returning to a failed query shows loading; the number of results is announced; only spaces send no request; fast typing sends one request; at most 20 searches in 10 seconds. Existing tests stay unchanged.

##### Files

- `NOTES.md`, `src/api/tvmaze.ts`, `src/components/ShowCard.tsx`, `src/components/ErrorMessage.tsx`, `src/App.tsx` — changed.
- `src/hooks/useShowSearch.ts` — new.
- `src/api/tvmaze.test.ts`, `src/App.test.tsx` — new tests.
- No new dependencies.

##### Verification

1. `npm test`, `npm run lint`, `npm run build` — all pass.
2. `npm run dev`, open http://localhost:5173/ in Chrome (claude-in-chrome):
   - Page loads with 20 cards.
   - Type «Breaking Bad» → a «Breaking Bad» card is visible, plus other matches if any; network shows `search/shows?q=Breaking%20Bad` with 200.
   - Type «zzzxq12345» → no cards, «Серіалів не знайдено.» visible.
   - Clear the field → 20 cards again.
   - Read console messages; quote any errors.
3. Report what was checked, what was seen, and what was not checked (e.g. screen reader output, slow network during search, mobile layout).

##### Decisions not specified by the user

- The empty message reuses the existing `EmptyState` text «Серіалів не знайдено.» (with a period), so the page has one wording.
- A search error has its own text «Не вдалося виконати пошук.» and a retry button, because a page reload would lose the query.
- A query of only spaces counts as empty.
- The number of search results is announced to screen readers. The top 20 on page load stay silent, as in Feature 1.

##### Noticed outside the task

- In NOTES.md, Feature 1 `### Plan` holds only the heading `#### Plan: TV series catalog (Feature 1)`; the plan text is missing. Not changed.

### Code review

#### Рев'ю 1

- Після повернення до попереднього запиту одразу видно старий результат або стару помилку, а не індикатор завантаження (nit). Рішення: виправити.
- Текст помилки пошуку радить оновити сторінку, а після оновлення введений запит зникає (nit). Рішення: виправити.
- Екранний диктор не повідомляє, що результати пошуку з'явилися (nit). Рішення: виправити.
- Однакові `id` у результатах пошуку дають однакові ключі React (nit). Рішення: окремо не озвучено; я не просив виправляти, код не змінено.
- Тест «лише пробіли» чекає реальні 400 мс і може не помітити помилку на повільному CI (nit). Рішення: виправити.
- Якщо топ-20 не завантажився, після очищення поля знову видно помилку, а повторного запиту немає (pre_existing). Рішення: окремо не озвучено; я не просив виправляти, код не змінено.

#### Рев'ю 2

- Після помилки пошуку не можна повторити той самий запит (important). Рішення: виправити.
- Пошук під час введення може перевищити ліміт запитів TVmaze, і код 429 одразу показується як помилка (important). Рішення: виправити.

#### Рев'ю 3

- Автоматичний повтор після 429 може не спрацювати в браузері, якщо відповідь приходить без заголовка CORS (important). Рішення: не виправляти.
- Паузи після 429 і всі повтори мають спільний тайм-аут 15 секунд (important). Рішення: не виправляти.

### After review

- Виправити знахідки 1, 2, 3 і 5 рев'ю 1.
- Пояснити, чи виправлення після рев'ю 1 прибирають причину, чи лише ховають симптом.
- Виправити обидві знахідки рев'ю 2.
- Пояснити, чи виправлення після рев'ю 2 прибирають причину, чи лише ховають симптом.
- Збільшити паузу пошуку з 300 до 500 мс і оновити план, щоб він збігався з кодом.

### Browser check

- Відкрив http://localhost:5173/ — побачив 20 карток і поле пошуку «Назва серіалу».
- Клікнув у поле і ввів «Breaking Bad» — побачив 8 карток, перша «Breaking Bad», серед інших «Breaking Bad: Original Minisodes» і «Talking Bad» з текстом «Немає рейтингу».
- Виділив текст і ввів «zzzxq12345» — карток немає, видно «Серіалів не знайдено.».
- Очистив поле — знову побачив 20 карток, перша «Breaking Bad».
- Прочитав консоль — помилок немає, лише службові повідомлення Vite.
- Ще раз ввів «Breaking Bad» — побачив один запит `search/shows?q=Breaking%20Bad` з відповіддю 200.
- Ще раз очистив поле — побачив 20 карток, нового запиту `/shows` не було.
- Після виправлень рев'ю 2 відкрив сторінку, імітував збій мережі підміною `fetch` і ввів «Breaking Bad» — побачив «Не вдалося виконати пошук.» і кнопку «Спробувати ще раз».
- Імітував відповідь 429 і натиснув кнопку «Спробувати ще раз» клавішею Enter — помилка зникла, фокус перейшов у поле пошуку, через 3 секунди пішов повторний запит і з'явилося 8 карток.
- Прочитав консоль після цих імітацій — одна помилка, спричинена імітованим збоєм: `Failed to search TV shows: TypeError: Failed to fetch`.

## Feature 3

### Prompt

Додай перемикач світлої і темної теми.
Вибрана тема зберігається після перезавантаження сторінки.
Готово, коли світлій темі сторінка має світлий фон і темний текст, а в темній темі — темний фон і світлий текст. Картки серіалів, поле пошуку, індикатор завантаження та повідомлення повинні відповідати вибраній темі.
Натисни на перемикач, активуй темну тему та перезавантаж сторінку. Перевір, що темна тема збереглася. Потім перемкнися на світлу тему, перезавантаж сторінку та перевір, що світла тема також збереглася.

Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Plan: Light and dark theme switch (Feature 3)

##### Context

The catalog has only a light look. The user wants a switch between a light and a dark theme, and the choice must survive a page reload. Light theme: light background, dark text. Dark theme: dark background, light text. Show cards, the search field, the loading indicator and messages follow the theme.

##### Питання та відповіді

1. Питання: Яку тему показувати при першому відкритті, коли користувач ще нічого не вибрав?
   Відповідь: Як у системі. Після натискання на перемикач діє лише збережений вибір.
2. Питання: Як має виглядати перемикач теми?
   Відповідь: Повзунок «увімкнено/вимкнено» з підписом «Темна тема».
3. Питання: Де розмістити перемикач теми?
   Відповідь: Праворуч від заголовка «Каталог серіалів», в одному рядку з ним. Поле пошуку лишається на місці.

##### Steps

###### 1. NOTES.md

Append a `## Feature 3` section at the end with `### Prompt` (the prompt unchanged), `### Plan changes` (in Ukrainian, or `None`), `### Plan` (this plan, headings shifted three levels down: `#` → `####`, `##` → `#####`, `###` → `######`). This is done before any code.

###### 2. `index.html`

Add a small inline script in `<head>`. It runs before the page is drawn, so a saved dark theme does not flash light first.

- Read `localStorage.theme` inside `try/catch` (storage can be blocked).
- Saved `dark` or `light` → use it. Anything else → use `matchMedia('(prefers-color-scheme: dark)')`.
- Dark → add the class `dark` to `<html>`.

###### 3. `src/index.css`

- `@custom-variant dark (&:where(.dark, .dark *));` so Tailwind `dark:` classes follow the class, not the system setting.
- `color-scheme: light` on `:root`, `color-scheme: dark` on `:root.dark`, so the scrollbar and the native clear button of the search field match the theme.

###### 4. New hook `src/hooks/useTheme.ts`

- Returns `{ isDark, toggleTheme }`.
- Initial value: whether `<html>` has the class `dark`. The script in `index.html` is the only place that decides the starting theme.
- `toggleTheme` changes the class and the state, and saves `dark` or `light` in `localStorage.theme`. If saving fails, the theme still changes and `console.warn` gives the reason.

###### 5. New component `src/components/ThemeToggle.tsx`

- `<button type="button" role="switch" aria-checked={isDark}>` with the visible label «Темна тема» and a slider. Works with mouse, Space and Enter. Has the same style of focus outline as the other controls.

###### 6. `src/App.tsx` and the other components

- `App.tsx`: put the `<h1>` and `ThemeToggle` in one flex row. The row wraps on a narrow screen.
- Add `dark:` classes next to the existing ones. The light look does not change.

| Part | Dark colors |
| --- | --- |
| Page, heading, footer (`App.tsx`) | background `slate-950`, heading `slate-100`, footer `slate-400` |
| Search field (`App.tsx`) | background `slate-900`, text `slate-100`, border `slate-700`, placeholder `slate-400` |
| `ShowCard.tsx` | background `slate-900`, border `slate-700`, name `slate-100`, rating `slate-300`, genres `slate-400`, «Немає постера» on `slate-800` |
| `LoadingIndicator.tsx` | text `slate-300`, ring `slate-700` with `indigo-400` |
| `EmptyState.tsx` | text `slate-300` |
| `ErrorMessage.tsx` | background `red-950`, border `red-800`, text `red-200`, button stays red with white text |

###### 7. Tests

- `src/App.test.tsx`: the switch is off without the class `dark` and on with it; a click adds the class and saves `dark`; a second click removes it and saves `light`; blocked storage does not break the switch; the theme change keeps the search text and sends no new request. Clear `localStorage` and the class after each test. Existing tests stay unchanged.
- New `src/theme-init.test.ts`: run the real script from `index.html` (imported with `?raw`): saved `dark` and saved `light` win over the system setting; no saved value or an unknown value → the system setting; blocked storage → the system setting.

##### Files

- `NOTES.md`, `index.html`, `src/index.css`, `src/App.tsx`, `src/components/ShowCard.tsx`, `LoadingIndicator.tsx`, `EmptyState.tsx`, `ErrorMessage.tsx`, `src/App.test.tsx` — changed.
- `src/hooks/useTheme.ts`, `src/components/ThemeToggle.tsx`, `src/theme-init.test.ts` — new.
- No new dependencies.

##### Verification

1. `npm test`, `npm run lint`, `npm run build` — all pass. Before the change: 91 tests pass.
2. `npm run dev`, open the page in Chrome (claude-in-chrome):
   - Click the switch to dark → dark background, light text, dark cards and search field. Reload → still dark.
   - Click the switch to light → light background, dark text. Reload → still light.
   - In both themes look at: cards, the search field with text, «Серіалів не знайдено.» (query «zzzxq12345»), the loading indicator and the search error. For the last two, delay or fail `fetch` in the page.
   - Read the computed background and text colors, not only screenshots.
   - Read the console and quote any errors. Mark the ones caused by the simulated failure.
3. Report what was checked, what was seen, and what was not checked (for example, other browsers, a real screen reader).

No commit until the user asks for it.

##### Decisions not specified by the user

- The choice is stored in `localStorage`, so it is per browser and per device. There is no server to keep it on.
- If nothing is saved and the system theme changes while the page is open, the page changes only after a reload. This keeps the code small.
- Two open tabs do not sync. The other tab takes the new theme after a reload.
- After the first click there is no way back to "as in the system" except clearing the site data. The switch has only two positions.
- The new interface text is in Ukrainian, like the rest of the page.

### Code review

#### Рев'ю 1

- У режимі високої контрастності Windows (forced colors) повзунок теми невидимий, тому не видно, чи ввімкнена темна тема (important). Рішення: виправити.

#### Рев'ю 2

- None

### After review

- Виправити знахідку 1 рев'ю 1.

### Browser check

- Відкрив http://localhost:5173/ без збереженої теми — побачив 20 карток і темну тему, бо в системі ввімкнена темна.
- Клікнув на повзунок «Темна тема» — тема стала світлою, у `localStorage` збереглося `light`.
- Ще раз клікнув на повзунок — тема стала темною, у `localStorage` збереглося `dark`.
- Перезавантажив сторінку — темна тема збереглася: темний фон, світлий текст, темні картки й поле пошуку.
- Клікнув на повзунок і перезавантажив сторінку — світла тема збереглася, хоча система темна: світлий фон, темний текст, білі картки й поле пошуку.
- Прочитав консоль після цих дій — помилок немає, лише службові повідомлення Vite.
- Ввів «zzzxq12345» у світлій темі — побачив темний текст «Серіалів не знайдено.» на світлому фоні.
- Клікнув на повзунок — побачив те саме повідомлення світлим текстом на темному фоні, введений запит залишився в полі.
- Імітував запит без відповіді підміною `fetch` і ввів «Breaking Bad» у темній темі — побачив індикатор завантаження в темних кольорах.
- Клікнув на повзунок під час завантаження — індикатор став світлої теми.
- Імітував збій мережі у світлій темі — побачив «Не вдалося виконати пошук.» темно-червоним текстом на світло-червоному фоні.
- Клікнув на повзунок — побачив те саме повідомлення світлим текстом на темно-червоному фоні.
- Прочитав консоль після імітації збою — одна помилка, спричинена імітацією: `Failed to search TV shows: TypeError: Simulated network failure`.
- До виправлення рев'ю 1 відкрив сторінку в окремому headless Chrome з імітацією forced colors і перемкнув повзунок скриптом — побачив лише напис «Темна тема», без повзунка.
- Після виправлення повторив те саме — побачив рамку й кружечок: ліворуч, коли вимкнено, і праворуч, коли ввімкнено.
- Після виправлення зробив знімки повзунка без імітації forced colors в обох темах — вони побайтно збігаються зі знімками до виправлення.

## Feature 4

### Prompt

Додай модальне вікно з детальною інформацією про серіал, яке відкривається після натискання на картку.
У модальному вікні покажи постер, назву серіалу, рейтинг, жанри, дату прем’єри, статус серіалу, короткий опис та посилання на TVmaze.
Використовуй наявний компонент src/components/ShowCard.tsx та стилізуй модальне вікно за допомогою Tailwind CSS відповідно до вибраної світлої або темної теми.
Готово, коли після натискання на картку відкривається модальне вікно з інформацією про вибраний серіал. Вікно закривається кнопкою закриття, клавішею Esc і натисканням поза його межами. Якщо певні дані відсутні, відповідні поля не відображаються. У модальному вікні немає undefined, null і порожніх полів.
Для перевірки натисни на картку серіалу «Breaking Bad» і перевір відображення його даних. Окремо перевір усі три способи закриття вікна. Перевір також відкриття іншого серіалу, відображення інформації з відсутніми даними та вигляд модального вікна у світлій і темній темах.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло. Після затвердження плану спершу створи в NOTES.md розділ «Feature 4» з підрозділами Prompt, Plan changes і Plan. У Prompt встав цей промпт без змін. У Plan changes перелічи українською, що я просив змінити в плані, або напиши None. У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Plan: Show details modal (Feature 4)

##### Context

A click on a show card now opens TVmaze in a new tab. The user wants the click to open a modal window in the catalog instead. The window shows the poster, name, rating, genres, premiere date, status, description and a TVmaze link. It follows the light or dark theme. Missing data is left out, so no `undefined`, `null` or empty field is visible.

The list and search responses already contain `status` and `summary`, but `normalizeShow` drops them. No extra request is needed.

##### Питання та відповіді

1. Питання: Якою мовою показувати статус серіалу?
   Відповідь: Українською. Невідомий новий статус показується як в API. Жанри лишаються англійською, як на картках.
2. Питання: Що означає «короткий опис» у вікні?
   Відповідь: Увесь summary без HTML-тегів. Якщо він довгий, вміст вікна прокручується.

##### Steps

###### 1. NOTES.md

Append a `## Feature 4` section at the end with `### Prompt` (the prompt unchanged), `### Plan changes` (in Ukrainian, or `None`), `### Plan` (this plan, headings three levels lower). This is done before any code.

###### 2. `src/api/tvmaze.ts`

- Add `status: string | null` and `summary: string | null` to `Show`.
- `normalizeShow`: keep a non-blank string. `null` gives `null`. Any other value gives `null` plus the existing "used defaults" warning.
- Drop blank genre names too, so the genres line cannot contain an empty item.

###### 3. New `src/format.ts`

- `formatRating`: moved from `ShowCard.tsx`, because the card and the modal both need it.
- `formatPremiered`: `2008-01-20` → «20 січня 2008 р.», calculated in UTC so the day does not shift. If the value is not a full valid date, only the year is shown.

###### 4. `src/components/ShowCard.tsx`

- New prop `onSelect(show)`. The link to TVmaze becomes a `<button>` inside the `<h2>`. Its clickable area covers the whole card, so a click anywhere on the card works and the heading stays valid for screen readers.
- The look, hover and focus outline of the card stay the same.

###### 5. New component `src/components/ShowModal.tsx`

- Props: `show`, `onClose`. Uses the native `<dialog>` with `showModal()`. The browser then provides Esc, keeps the focus inside, blocks the page behind, and returns the focus to the card after closing.
- All three ways to close go through the dialog `close` event, which calls `onClose`:
  - the «Закрити» button (×), always visible while the content scrolls;
  - Esc, handled by the browser;
  - a click on the backdrop. The press must also start on the backdrop, so selecting text and releasing the mouse outside does not close the window.
- Content: poster, name, then «Рейтинг», «Жанри», «Дата прем'єри», «Статус», «Опис», and the link «Відкрити на TVmaze» (new tab).
- Each field is rendered only when it has a value. A missing poster leaves no placeholder or gap.
- Status texts: Ended «Завершено», Running «Виходить», To Be Determined «Ще не визначено», In Development «У розробці».
- The summary HTML is parsed with `DOMParser` and shown as plain text paragraphs. No raw HTML is inserted into the page. A summary with tags but no text counts as missing.
- Tailwind styles: `white` / `slate-900` background, `slate-900` / `slate-100` text, the same indigo focus outline as the other controls, dark semi-transparent backdrop. Poster beside the text on wide screens, above it on narrow ones. The height is limited to the screen.

###### 6. `src/App.tsx` and `src/index.css`

- `App` keeps the selected show in state, passes `onSelect` to the cards and renders `ShowModal` when a show is selected.
- `index.css`: the page behind does not scroll while a dialog is open.

###### 7. Tests

- `src/test/setup.ts`: a small stand-in for `showModal()` and `close()`, because the installed jsdom 31.1.0 does not have them.
- `src/test/fixtures.ts`: add `status` and `summary`.
- `src/App.test.tsx`, new cases: a card click opens the modal with all fields of that show; the close button and a backdrop click close it; a click inside, or a press that starts inside, does not; another show opens with its own data; a show with missing data has no such labels and no `undefined` or `null`; HTML in the summary is shown as text; a date that is only a year.
- `src/api/tvmaze.test.ts`, new cases: valid, `null`, blank and wrong-type `status` and `summary`; blank genres.
- Two existing tests change because the requested behavior changes: the poster alt test looks for a button instead of a link, and the "keeps only the checked fields" test expects `status` and `summary`.

##### Files

- `NOTES.md`, `src/api/tvmaze.ts`, `src/components/ShowCard.tsx`, `src/App.tsx`, `src/index.css`, `src/test/setup.ts`, `src/test/fixtures.ts`, `src/App.test.tsx`, `src/api/tvmaze.test.ts` — changed.
- `src/format.ts`, `src/components/ShowModal.tsx` — new.
- No new dependencies.

##### Verification

1. `npm test`, `npm run lint`, `npm run build` — run before the first code change for a baseline, and again at the end.
2. `npm run dev`, open the page in Chrome (claude-in-chrome):
   - Click the «Breaking Bad» card → compare every field with the API: 9,2; Drama, Crime, Thriller; 20 січня 2008 р.; «Завершено»; description; link to `tvmaze.com/shows/169/breaking-bad`.
   - Close the window three times: with the button, with a real Esc key press, and with a click outside. Check that a click inside does not close it.
   - Open another show → its data is shown, nothing is left from «Breaking Bad».
   - Missing data: search «Talking Bad» (no rating and no genres in the API). Then replace `fetch` in the page to get a show without a poster, date, status and description.
   - Look at the window in the light and dark themes, and read the computed colors.
   - Check that the focus returns to the card and that a long description scrolls.
   - Read the console and quote any errors.
3. Report what was checked, what was seen, and what was not checked (for example, other browsers, a real phone, a real screen reader).

No commit until the user asks for it.

##### Decisions not specified by the user

- A card no longer opens TVmaze directly, and Ctrl/Cmd-click on a card no longer opens a new tab. The TVmaze link is now in the modal.
- Cards keep «Немає рейтингу» and «Немає постера». The rule about hidden missing fields applies to the modal only.
- The modal uses the medium poster that the card already loaded. It appears at once, but is less sharp on high-density screens. The original files can be much larger.
- The open modal is not stored in the URL: a reload closes it, and the browser Back button does not close it.
- The new interface text is in Ukrainian, like the rest of the page. The description stays in English, because TVmaze has no Ukrainian text.

### Code review

#### Рев'ю 1

- Подвійне натискання на картку біля краю сторінки відкриває вікно й одразу закриває його, бо друге натискання потрапляє на фон (important). Рішення: виправити.
- Слова з різних блоків опису злипаються, якщо summary містить інші теги, ніж `<p>` і `<br>`, наприклад `<li>` або `<div>` (important). Рішення: виправити.
- Довгий опис може не прокручуватися з клавіатури в Safari і старих версіях Chrome, бо область прокрутки не отримує фокус (important). Рішення: виправити.

#### Рев'ю 2

- Подвійне натискання на фон або на × закриває вікно й одразу відкриває інше, бо друге натискання потрапляє на картку під курсором (important). Рішення: виправити за варіантом 2 — у `ShowModal.tsx` для всієї сторінки, а не лише в `ShowCard.tsx`, як радило рев'ю.

#### Рев'ю 3

- None

### After review

- Виправити всі три знахідки рев'ю 1.
- Пояснити, чи виправлення після рев'ю 1 прибирають причину, чи лише ховають симптом.
- Виправити знахідку рев'ю 2 за варіантом 2.

### Browser check

- Відкрив http://localhost:5173/ — побачив 20 карток у світлій темі, перша «Breaking Bad».
- Клікнув на картку «Breaking Bad» — відкрилося вікно: постер, ★ 9,2, Drama, Crime, Thriller, 20 січня 2008 р., «Завершено», опис і посилання на TVmaze; дані збіглися з API.
- Порівняв сторінку до і після відкриття вікна — побачив, що вона зсувається вбік, бо зникає смуга прокрутки; після виправлення повторив — зсуву немає.
- Клікнув усередині вікна — вікно лишилося відкритим.
- Виділив мишею текст у вікні й відпустив кнопку миші поза ним — вікно лишилося відкритим.
- Клікнув на × — вікно закрилося.
- Клікнув на текст картки «Breaking Bad» і натиснув Esc — вікно відкрилося й закрилося, фокус повернувся на картку.
- Відкрив вікно і клікнув поза ним — вікно закрилося.
- Клікнув на картку «Firefly» — побачив дані «Firefly», від «Breaking Bad» нічого не лишилося.
- Клікнув на перемикач теми й відкрив «Breaking Bad» — побачив темне вікно зі світлим текстом; у світлій темі вікно біле з темним текстом.
- Ввів у пошук «Talking Bad» і клікнув на першу картку — полів «Рейтинг» і «Жанри» немає, решта даних є.
- Імітував серіал без даних підміною `fetch`, ввів «simulated» і клікнув на його картку — побачив лише назву, × і посилання, без `undefined`, `null` і порожніх полів.
- Імітував серіал із дуже довгим описом, відкрив його і прокрутив коліщатком — вміст прокрутився, назва і × лишилися на місці.
- Виділив фокусом картку «Breaking Bad» і натиснув Enter — вікно відкрилося, на × видно рамку фокуса.
- Відкрив сторінку в рамці шириною 390 px і відкрив «Breaking Bad» скриптом — постер над текстом, усе вміщується, вміст прокручується до посилання.
- Прочитав консоль після цих дій — помилок немає, лише службові повідомлення Vite.
- Після виправлень рев'ю 1 двічі швидко клікнув на «Breaking Bad» — вікно лишилося відкритим, хоча другий клік потрапив на фон.
- Клікнув один раз поза вікном — вікно закрилося.
- Імітував опис зі списком і відкрив серіал — «Season one» і «Season two» показані окремими рядками.
- Натиснув Tab і 5 разів стрілку вниз у вікні з довгим описом — побачив рамку фокуса, опис прокрутився на 200 px.
- Натиснув Esc — вікно закрилося.
- Прочитав консоль після виправлень рев'ю 1 — нових повідомлень немає.
- Після виправлення рев'ю 2 двічі клікнув на фон над карткою «Person of Interest» — вікно закрилося, інше не відкрилося.
- Двічі клікнув на фон над перемикачем теми — вікно закрилося, тема не змінилася.
- Двічі клікнув на × у вікні «Firefly» над карткою «The Wire» — вікно закрилося, інше не відкрилося.
- Двічі клікнув на картку «The Wire» там, де з'являється × — вікно відкрилося й лишилося відкритим.
- Клікнув на × один раз — вікно закрилося.
- Прочитав консоль після виправлення рев'ю 2 — нових повідомлень немає.
