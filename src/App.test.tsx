import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { SEARCH_URL, SHOWS_URL, type Show } from './api/tvmaze'
import { SEARCH_DEBOUNCE_MS } from './hooks/useShowSearch'
import { makeShow } from './test/fixtures'

function mockFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(impl)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function silenceConsoleError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {})
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

describe('App', () => {
  it('shows a loading indicator before the response', () => {
    mockFetch(() => new Promise<Response>(() => {}))
    render(<App />)
    expect(screen.getByText('Завантаження серіалів…', { selector: '[aria-hidden] span' })).toBeVisible()
  })

  it('renders the live region empty first and adds the loading text after mount', () => {
    mockFetch(() => new Promise<Response>(() => {}))
    // renderToString runs no effects: this is the first render's markup.
    const firstRender = document.createElement('div')
    firstRender.innerHTML = renderToString(<App />)
    expect(firstRender.querySelector('[role="status"]')).toBeEmptyDOMElement()

    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('Завантаження серіалів…')
  })

  it('shows 20 cards when the API returns more shows', async () => {
    const shows = Array.from({ length: 25 }, (_, i) => makeShow(i + 1, 5 + i / 10))
    mockFetch(() => Promise.resolve(Response.json(shows)))
    render(<App />)
    const cards = await screen.findAllByRole('listitem')
    expect(cards).toHaveLength(20)
    // Ratings rise with the id, so the top 20 are ids 25..6, highest first.
    const names = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(names[0]).toBe('Show 25')
    expect(names[19]).toBe('Show 6')
    for (const id of [1, 2, 3, 4, 5]) {
      expect(names).not.toContain(`Show ${id}`)
    }
    // The live region text is set in a passive effect, which can run after the cards appear.
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement())
    expect(screen.queryByText('Завантаження серіалів…')).not.toBeInTheDocument()
  })

  it('still renders the cards when an item has unexpected field types', async () => {
    const odd = {
      ...makeShow(1, 9),
      genres: null,
      premiered: 2010,
      image: { medium: null, original: null },
    }
    const noName = { ...makeShow(3, 9.5), name: null }
    const textRating = { ...makeShow(4, 9.9), rating: { average: '9.9' } }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockFetch(() =>
      Promise.resolve(Response.json([odd, null, noName, textRating, makeShow(2, 8)])),
    )
    render(<App />)
    const cards = await screen.findAllByRole('listitem')
    expect(cards).toHaveLength(3)
    // The text rating "9.9" is converted, so show 4 ranks first and shows its rating.
    expect(cards[0]).toHaveTextContent('Show 4')
    expect(cards[0]).toHaveTextContent('★ 9,9')
    expect(cards[1]).toHaveTextContent('Show 1')
    expect(cards[1]).toHaveTextContent('Немає постера')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // One warning each: show 1 fields, the null item, show 3 without a name, show 4 rating.
    expect(warn).toHaveBeenCalledTimes(4)
  })

  it('does not repeat the show name in the poster alt text', async () => {
    const show = {
      ...makeShow(1, 9),
      image: { medium: 'https://example.test/p.jpg', original: 'https://example.test/o.jpg' },
    }
    mockFetch(() => Promise.resolve(Response.json([show])))
    render(<App />)
    const button = await screen.findByRole('button', { name: /Show 1/ })
    expect(button.closest('li')?.querySelector('img')).toHaveAttribute('alt', '')
    expect(button).toHaveAccessibleName(expect.not.stringContaining('Постер'))
  })

  it('shows a message when no show has a rating', async () => {
    mockFetch(() => Promise.resolve(Response.json([makeShow(1, null), makeShow(2, null)])))
    render(<App />)
    const emptyText = await screen.findByText('Серіалів не знайдено.', {
      selector: 'main > p:not([role])',
    })
    expect(emptyText).toBeVisible()
    // Hidden from screen readers: the live region already announces this text.
    expect(emptyText).toHaveAttribute('aria-hidden', 'true')
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Серіалів не знайдено.'),
    )
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('gives the rating a text label for screen readers and hides the star', async () => {
    mockFetch(() => Promise.resolve(Response.json([makeShow(1, 8.5)])))
    render(<App />)
    const [card] = await screen.findAllByRole('listitem')
    expect(card).toHaveTextContent('Рейтинг ★ 8,5')
    expect(screen.getByText('★', { exact: false })).toHaveAttribute('aria-hidden', 'true')
  })

  it('formats ratings with a decimal comma and one decimal digit', async () => {
    mockFetch(() => Promise.resolve(Response.json([makeShow(1, 9), makeShow(2, 8.25)])))
    render(<App />)
    const cards = await screen.findAllByRole('listitem')
    expect(cards[0]).toHaveTextContent('★ 9,0')
    expect(cards[1]).toHaveTextContent('★ 8,3')
  })

  it('shows an error message and logs a clear cause when the API returns non-array JSON', async () => {
    const consoleError = silenceConsoleError()
    mockFetch(() => Promise.resolve(Response.json({ error: 'unexpected' })))
    render(<App />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to load TV shows:',
      expect.objectContaining({
        message: 'TVmaze returned unexpected data: expected an array of shows',
      }),
    )
  })

  it('shows an error message and logs the cause when the request fails', async () => {
    const consoleError = silenceConsoleError()
    const cause = new TypeError('Failed to fetch')
    mockFetch(() => Promise.reject(cause))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити серіали')
    expect(consoleError).toHaveBeenCalledWith('Failed to load TV shows:', cause)
  })

  it('shows an error message and logs the cause when the API returns HTTP 500', async () => {
    const consoleError = silenceConsoleError()
    mockFetch(() => Promise.resolve(new Response('error', { status: 500 })))
    render(<App />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to load TV shows:',
      expect.objectContaining({ message: 'TVmaze request failed: HTTP 500' }),
    )
  })

  it('shows an error message when the request times out', async () => {
    const consoleError = silenceConsoleError()
    mockFetch(() => Promise.reject(new DOMException('signal timed out', 'TimeoutError')))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити серіали')
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to load TV shows:',
      expect.objectContaining({ name: 'TimeoutError' }),
    )
  })

  it('ignores a request aborted by the StrictMode effect re-run', async () => {
    const consoleError = vi.spyOn(console, 'error')
    const shows = Array.from({ length: 25 }, (_, i) => makeShow(i + 1, 5 + i / 10))
    let call = 0
    const fetchMock = mockFetch((_url, init) => {
      call += 1
      if (call === 1) {
        // The first request is aborted; its rejection arrives after the second request succeeds.
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            setTimeout(() => reject(new DOMException('Aborted', 'AbortError')), 20)
          })
        })
      }
      return Promise.resolve(Response.json(shows))
    })

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )

    expect(await screen.findAllByRole('listitem')).toHaveLength(20)
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(20)
    expect(consoleError).not.toHaveBeenCalled()
  })
})

describe('App search', () => {
  const topShows = Array.from({ length: 25 }, (_, i) => makeShow(i + 1, 5 + i / 10))

  // Answers the top shows request and each search request by its query.
  function mockApi(search: (query: string) => Promise<Response>) {
    return mockFetch((url) => {
      if (url === SHOWS_URL) return Promise.resolve(Response.json(topShows))
      if (url.startsWith(`${SEARCH_URL}?q=`)) {
        return search(decodeURIComponent(url.slice(SEARCH_URL.length + 3)))
      }
      return Promise.reject(new Error(`Unexpected URL ${url}`))
    })
  }

  function typeQuery(text: string) {
    fireEvent.change(screen.getByRole('searchbox', { name: 'Пошук серіалу за назвою' }), {
      target: { value: text },
    })
  }

  function cardNames() {
    return screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
  }

  it('shows the search results in API order instead of the top shows', async () => {
    const breakingBad = { ...makeShow(169, 9.2), name: 'Breaking Bad' }
    const other = { ...makeShow(500, null), name: 'Breaking Bad: Original Minisodes' }
    mockApi((query) =>
      Promise.resolve(
        Response.json(
          query === 'Breaking Bad'
            ? [
                { score: 0.9, show: breakingBad },
                { score: 0.5, show: other },
              ]
            : [],
        ),
      ),
    )
    render(<App />)
    expect(await screen.findAllByRole('listitem')).toHaveLength(20)

    typeQuery('Breaking Bad')
    await waitFor(() =>
      expect(cardNames()).toEqual(['Breaking Bad', 'Breaking Bad: Original Minisodes']),
    )
    const cards = screen.getAllByRole('listitem')
    expect(cards[0]).toHaveTextContent('★ 9,2')
    expect(cards[1]).toHaveTextContent('Немає рейтингу')
  })

  it('shows the empty message when nothing is found', async () => {
    mockApi(() => Promise.resolve(Response.json([])))
    render(<App />)
    await screen.findAllByRole('listitem')

    typeQuery('zzzxq12345')
    expect(
      await screen.findByText('Серіалів не знайдено.', { selector: 'main > p:not([role])' }),
    ).toBeVisible()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('shows the top 20 again without a new request when the field is cleared', async () => {
    const fetchMock = mockApi(() => Promise.resolve(Response.json([])))
    render(<App />)
    await screen.findAllByRole('listitem')
    const topNames = cardNames()

    typeQuery('zzzxq12345')
    await screen.findByText('Серіалів не знайдено.', { selector: 'main > p:not([role])' })

    typeQuery('')
    expect(screen.getAllByRole('listitem')).toHaveLength(20)
    expect(cardNames()).toEqual(topNames)
    const topRequests = fetchMock.mock.calls.filter(([url]) => url === SHOWS_URL)
    expect(topRequests).toHaveLength(1)
  })

  it('does not send a request for a query of only spaces', async () => {
    const fetchMock = mockApi(() => Promise.resolve(Response.json([])))
    render(<App />)
    await screen.findAllByRole('listitem')

    // Fake timers: the debounce delay passes for sure, without a real wait.
    vi.useFakeTimers()
    try {
      typeQuery('   ')
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(screen.getAllByRole('listitem')).toHaveLength(20)
    } finally {
      vi.useRealTimers()
    }
  })

  it('sends one request for fast typing and shows only the last query results', async () => {
    const fetchMock = mockApi((query) =>
      Promise.resolve(Response.json([{ score: 1, show: { ...makeShow(1, 8), name: query } }])),
    )
    render(<App />)
    await screen.findAllByRole('listitem')

    typeQuery('Br')
    typeQuery('Bre')
    typeQuery('Breaking')
    await waitFor(() => expect(cardNames()).toEqual(['Breaking']))
    const searchRequests = fetchMock.mock.calls.filter(([url]) => url.startsWith(SEARCH_URL))
    expect(searchRequests).toHaveLength(1)
  })

  it('shows an error message and logs the cause when the search fails', async () => {
    const consoleError = silenceConsoleError()
    const cause = new TypeError('Failed to fetch')
    mockApi(() => Promise.reject(cause))
    render(<App />)
    await screen.findAllByRole('listitem')

    typeQuery('Breaking Bad')
    const alert = await screen.findByRole('alert')
    // The search error does not advise a reload: a reload would lose the query.
    expect(alert).toHaveTextContent('Не вдалося виконати пошук.')
    expect(alert).not.toHaveTextContent('оновити сторінку')
    expect(consoleError).toHaveBeenCalledWith('Failed to search TV shows:', cause)
  })

  it('shows loading, not the old error, when the user returns to a failed query', async () => {
    silenceConsoleError()
    let breakingCalls = 0
    mockApi((query) => {
      if (query !== 'Breaking') return Promise.resolve(Response.json([]))
      breakingCalls += 1
      // The first request fails; the repeated one stays pending.
      return breakingCalls === 1
        ? Promise.reject(new TypeError('Failed to fetch'))
        : new Promise<Response>(() => {})
    })
    render(<App />)
    await screen.findAllByRole('listitem')

    typeQuery('Breaking')
    await screen.findByRole('alert')

    typeQuery('Breakin')
    typeQuery('Breaking')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Завантаження серіалів…', { selector: '[aria-hidden] span' })).toBeVisible()
  })

  it('announces the number of found shows to screen readers', async () => {
    mockApi(() =>
      Promise.resolve(
        Response.json([
          { score: 1, show: makeShow(1, 8) },
          { score: 0.5, show: makeShow(2, null) },
        ]),
      ),
    )
    render(<App />)
    await screen.findAllByRole('listitem')
    // The top list on page load is not announced (Feature 1 decision).
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement())

    typeQuery('Show')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Знайдено серіалів: 2'))
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('repeats a failed search with the same query when the retry button is pressed', async () => {
    silenceConsoleError()
    const queries: string[] = []
    mockApi((query) => {
      queries.push(query)
      return queries.length === 1
        ? Promise.reject(new TypeError('Failed to fetch'))
        : Promise.resolve(Response.json([{ score: 1, show: { ...makeShow(1, 8), name: query } }]))
    })
    render(<App />)
    await screen.findAllByRole('listitem')

    typeQuery('Breaking Bad')
    fireEvent.click(await screen.findByRole('button', { name: 'Спробувати ще раз' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Завантаження серіалів…', { selector: '[aria-hidden] span' })).toBeVisible()
    // The button is gone, so the focus moves to the field instead of getting lost.
    expect(screen.getByRole('searchbox')).toHaveFocus()

    await waitFor(() => expect(cardNames()).toEqual(['Breaking Bad']))
    expect(queries).toEqual(['Breaking Bad', 'Breaking Bad'])
  })

  it.each([310, 400, 510])(
    'sends at most 20 searches in 10 seconds when the query changes every %i ms',
    async (pauseMs) => {
      // TVmaze allows at least 20 calls per 10 seconds per IP address.
      const search = vi.fn(() => new Promise<Response>(() => {}))
      mockApi(search)
      render(<App />)
      await screen.findAllByRole('listitem')

      vi.useFakeTimers()
      try {
        for (let elapsed = 0, i = 0; elapsed + pauseMs <= 10_000; elapsed += pauseMs, i += 1) {
          typeQuery(`query ${i}`)
          vi.advanceTimersByTime(pauseMs)
        }
        expect(search.mock.calls.length).toBeLessThanOrEqual(20)
      } finally {
        vi.useRealTimers()
      }
    },
  )
})

describe('App theme', () => {
  function themeSwitch() {
    return screen.getByRole('switch', { name: 'Темна тема' })
  }

  function pageIsDark() {
    return document.documentElement.classList.contains('dark')
  }

  it('shows the switch off in the light theme', () => {
    mockFetch(() => new Promise<Response>(() => {}))
    render(<App />)
    expect(themeSwitch()).not.toBeChecked()
  })

  it('shows the switch on when the page starts dark', () => {
    document.documentElement.classList.add('dark')
    mockFetch(() => new Promise<Response>(() => {}))
    render(<App />)
    expect(themeSwitch()).toBeChecked()
  })

  it('changes and saves the theme on each click', () => {
    mockFetch(() => new Promise<Response>(() => {}))
    render(<App />)

    fireEvent.click(themeSwitch())
    expect(themeSwitch()).toBeChecked()
    expect(pageIsDark()).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')

    fireEvent.click(themeSwitch())
    expect(themeSwitch()).not.toBeChecked()
    expect(pageIsDark()).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('still changes the theme and logs the cause when storage is blocked', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const cause = new DOMException('Blocked', 'SecurityError')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw cause
    })
    mockFetch(() => new Promise<Response>(() => {}))
    render(<App />)

    fireEvent.click(themeSwitch())
    expect(themeSwitch()).toBeChecked()
    expect(pageIsDark()).toBe(true)
    expect(warn).toHaveBeenCalledWith('Failed to save the theme:', cause)
  })

  it('keeps the search text and sends no new request when the theme changes', async () => {
    const fetchMock = mockFetch((url) =>
      Promise.resolve(
        Response.json(url === SHOWS_URL ? [makeShow(1, 9)] : [{ score: 1, show: makeShow(2, 8) }]),
      ),
    )
    render(<App />)
    await screen.findByText('Show 1')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Show 2' } })
    await screen.findByText('Show 2')
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // Fake timers: a wrongly restarted search would send its request after the debounce.
    vi.useFakeTimers()
    try {
      fireEvent.click(themeSwitch())
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2)
    } finally {
      vi.useRealTimers()
    }
    expect(screen.getByRole('searchbox')).toHaveValue('Show 2')
    expect(screen.getByText('Show 2')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('App show modal', () => {
  const breakingBad = {
    ...makeShow(169, 9.2),
    name: 'Breaking Bad',
    url: 'https://www.tvmaze.com/shows/169/breaking-bad',
    genres: ['Drama', 'Crime'],
    premiered: '2008-01-20',
    status: 'Ended',
    summary: '<p><b>Breaking Bad</b> follows Walter &amp; Jesse.</p><p>Second<br />third.</p>',
    image: { medium: 'https://example.test/m.jpg', original: 'https://example.test/o.jpg' },
  }

  async function openModal(show: Show, ...others: unknown[]) {
    mockFetch(() => Promise.resolve(Response.json([show, ...others])))
    // StrictMode, as in main.tsx: the modal must survive the effect re-run.
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    fireEvent.click(await screen.findByRole('button', { name: show.name }))
    return screen.getByRole('dialog', { name: show.name })
  }

  function labels(dialog: HTMLElement) {
    return Array.from(dialog.querySelectorAll('dt'), (dt) => dt.textContent)
  }

  function fieldValue(dialog: HTMLElement, label: string) {
    return within(dialog).getByText(label, { selector: 'dt' }).nextElementSibling
  }

  it('shows all the data of the clicked show', async () => {
    const dialog = await openModal(breakingBad)
    expect(dialog.querySelector('img')).toHaveAttribute('src', 'https://example.test/m.jpg')
    expect(labels(dialog)).toEqual(['Рейтинг', 'Жанри', "Дата прем'єри", 'Статус', 'Опис'])
    expect(fieldValue(dialog, 'Рейтинг')).toHaveTextContent('★ 9,2')
    expect(fieldValue(dialog, 'Жанри')).toHaveTextContent('Drama, Crime')
    expect(fieldValue(dialog, "Дата прем'єри")).toHaveTextContent('20 січня 2008 р.')
    expect(fieldValue(dialog, 'Статус')).toHaveTextContent('Завершено')
    expect(within(dialog).getByRole('link', { name: 'Відкрити на TVmaze' })).toHaveAttribute(
      'href',
      breakingBad.url,
    )
  })

  it('shows the summary as text paragraphs, without its HTML', async () => {
    const dialog = await openModal(breakingBad)
    const paragraphs = Array.from(
      fieldValue(dialog, 'Опис')?.querySelectorAll('p') ?? [],
      (p) => p.innerHTML,
    )
    expect(paragraphs).toEqual(['Breaking Bad follows Walter &amp; Jesse.', 'Second', 'third.'])
  })

  it.each([
    ['Intro<ul><li>Season one</li><li>Season two</li></ul>', ['Intro', 'Season one', 'Season two']],
    ['<div class="a">First.</div><div>Second.</div>', ['First.', 'Second.']],
    ['<h3>Title</h3>Text with <b>bold</b> word', ['Title', 'Text with bold word']],
  ])('keeps the blocks of the summary %j apart', async (summary, expected) => {
    const dialog = await openModal({ ...breakingBad, summary })
    const paragraphs = fieldValue(dialog, 'Опис')?.querySelectorAll('p') ?? []
    expect(Array.from(paragraphs, (p) => p.textContent)).toEqual(expected)
  })

  it('lets the keyboard focus the scrolling content', async () => {
    const dialog = await openModal(breakingBad)
    const content = within(dialog).getByRole('region', { name: 'Інформація про серіал' })
    content.focus()
    expect(content).toHaveFocus()
  })

  it('closes with the close button', async () => {
    const dialog = await openModal(breakingBad)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes with a click on the backdrop', async () => {
    const dialog = await openModal(breakingBad)
    // The browser reports the dialog element as the target of a backdrop click.
    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('stays open when the second click of a double click lands on the backdrop', async () => {
    const dialog = await openModal(breakingBad)
    // The first click opened the modal; the browser counts the second one as detail 2.
    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog, { detail: 2 })
    expect(dialog).toBeInTheDocument()
  })

  it('does not pass the rest of the opening double click to the close button or the link', async () => {
    const dialog = await openModal(breakingBad)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }), { detail: 2 })
    expect(dialog).toBeInTheDocument()
    // fireEvent returns false when the default action (here: opening the link) is prevented.
    const link = within(dialog).getByRole('link', { name: 'Відкрити на TVmaze' })
    expect(fireEvent.click(link, { detail: 3 })).toBe(false)
  })

  it.each(['backdrop', 'close button'])(
    'does not pass the rest of a double click on the %s to the page behind',
    async (target) => {
      const dialog = await openModal(breakingBad, makeShow(2, 8))
      if (target === 'backdrop') fireEvent.pointerDown(dialog)
      fireEvent.click(
        target === 'backdrop' ? dialog : within(dialog).getByRole('button', { name: 'Закрити' }),
        { detail: 1 },
      )
      expect(dialog).not.toBeInTheDocument()

      // The second and third clicks land on whatever the closed modal uncovered.
      const card = screen.getByRole('button', { name: 'Show 2' })
      const themeSwitch = screen.getByRole('switch', { name: 'Темна тема' })
      fireEvent.click(themeSwitch, { detail: 2 })
      fireEvent.click(card, { detail: 3 })
      expect(themeSwitch).not.toBeChecked()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      // A new single click works at once.
      fireEvent.click(card, { detail: 1 })
      expect(screen.getByRole('dialog', { name: 'Show 2' })).toBeInTheDocument()
    },
  )

  it('stays open after a click inside or a press that starts inside', async () => {
    const dialog = await openModal(breakingBad)
    const status = within(dialog).getByText('Завершено')
    fireEvent.pointerDown(status)
    fireEvent.click(status)
    expect(dialog).toBeInTheDocument()

    // Text selection that ends outside: the press is inside, the click is on the dialog.
    fireEvent.pointerDown(status)
    fireEvent.click(dialog)
    expect(dialog).toBeInTheDocument()
  })

  it('shows the data of another show after the first one is closed', async () => {
    const first = await openModal(breakingBad, { ...makeShow(2, 8), status: 'Running' })
    fireEvent.click(within(first).getByRole('button', { name: 'Закрити' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show 2' }))

    const second = screen.getByRole('dialog', { name: 'Show 2' })
    expect(fieldValue(second, 'Статус')).toHaveTextContent('Виходить')
    expect(fieldValue(second, 'Опис')).toHaveTextContent('Summary of show 2.')
    expect(second).not.toHaveTextContent('Breaking Bad')
    expect(second.querySelector('img')).not.toBeInTheDocument()
  })

  it('leaves out every field without data', async () => {
    mockFetch((url) =>
      Promise.resolve(
        Response.json(
          url === SHOWS_URL
            ? []
            : [
                {
                  score: 1,
                  show: {
                    ...makeShow(3, null),
                    genres: [],
                    premiered: null,
                    status: null,
                    // Tags without text count as missing too.
                    summary: '<p> </p>',
                  },
                },
              ],
        ),
      ),
    )
    render(<App />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Show 3' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Show 3' }))

    const dialog = screen.getByRole('dialog', { name: 'Show 3' })
    expect(dialog.querySelector('img, dl')).not.toBeInTheDocument()
    // Only the name, the close button and the link are left.
    expect(dialog.textContent).toBe('Show 3×Відкрити на TVmaze')
  })

  it.each([
    ['1999', '1999'],
    ['2008-02-31', '2008'],
  ])('shows only the year when the premiere date is %j', async (premiered, text) => {
    const dialog = await openModal({ ...breakingBad, premiered })
    expect(fieldValue(dialog, "Дата прем'єри")?.textContent).toBe(text)
  })

  it('shows an unknown status as the API gives it', async () => {
    const dialog = await openModal({ ...breakingBad, status: 'On Hiatus' })
    expect(fieldValue(dialog, 'Статус')).toHaveTextContent('On Hiatus')
  })
})
