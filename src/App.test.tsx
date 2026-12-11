import { render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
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
    const link = await screen.findByRole('link', { name: /Show 1/ })
    expect(link.querySelector('img')).toHaveAttribute('alt', '')
    expect(link).toHaveAccessibleName(expect.not.stringContaining('Постер'))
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
