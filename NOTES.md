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

### Plan

#### Plan: TV series catalog (Feature 1)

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
