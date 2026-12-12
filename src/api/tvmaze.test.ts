import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeShow } from '../test/fixtures'
import { SEARCH_URL, fetchTopShows, normalizeShow, searchShows, selectTopRated } from './tvmaze'

afterEach(() => {
  vi.restoreAllMocks()
})

function spyWarn() {
  return vi.spyOn(console, 'warn').mockImplementation(() => {})
}

describe('selectTopRated', () => {
  it('drops shows without rating', () => {
    const result = selectTopRated([makeShow(1, null), makeShow(2, 7)], 20)
    expect(result.map((s) => s.id)).toEqual([2])
  })

  it('sorts by rating, highest first', () => {
    const result = selectTopRated([makeShow(1, 6), makeShow(2, 9), makeShow(3, 7.5)], 20)
    expect(result.map((s) => s.id)).toEqual([2, 3, 1])
  })

  it('returns at most the limit', () => {
    const shows = Array.from({ length: 30 }, (_, i) => makeShow(i + 1, i % 10))
    expect(selectTopRated(shows, 20)).toHaveLength(20)
  })
})

describe('normalizeShow', () => {
  it('keeps a valid show unchanged and does not warn', () => {
    const warn = spyWarn()
    const show = {
      ...makeShow(1, 8),
      image: { medium: 'https://example.test/m.jpg', original: 'https://example.test/o.jpg' },
    }
    expect(normalizeShow(show)).toEqual(show)
    expect(warn).not.toHaveBeenCalled()
  })

  it('keeps only the checked fields and drops other raw fields', () => {
    const raw = {
      ...makeShow(1, 8),
      network: { name: 'AMC' },
      _embedded: { cast: [] },
      rating: { average: 8, extra: 1 },
    }
    const result = normalizeShow(raw)
    expect(Object.keys(result ?? {}).sort()).toEqual(
      ['genres', 'id', 'image', 'name', 'premiered', 'rating', 'status', 'summary', 'url'].sort(),
    )
    expect(result?.rating).toEqual({ average: 8 })
  })

  it('keeps a null premiered and a null image without a warning', () => {
    const warn = spyWarn()
    const show = { ...makeShow(1, 8), premiered: null, image: null }
    expect(normalizeShow(show)).toEqual(show)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['id is a string', { id: '1' }, 'id'],
    ['id is NaN', { id: Number.NaN }, 'id'],
    ['name is missing', { name: undefined }, 'name'],
    ['name is empty', { name: '  ' }, 'name'],
    ['name is an object', { name: { text: 'x' } }, 'name'],
    ['url is missing', { url: undefined }, 'url'],
    ['url is not http(s)', { url: 'javascript:alert(1)' }, 'url'],
  ])('skips the show and warns when %s', (_case, override, field) => {
    const warn = spyWarn()
    expect(normalizeShow({ ...makeShow(1, 8), ...override })).toBeNull()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(`skipped show with invalid ${field}`),
      expect.anything(),
    )
  })

  it('lists every invalid required field in one warning', () => {
    const warn = spyWarn()
    expect(normalizeShow({ id: null, name: 5, url: null })).toBeNull()
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toContain('invalid id, name, url')
  })

  it.each([null, 'text', 42])('skips a non-object item (%s) and warns', (item) => {
    const warn = spyWarn()
    expect(normalizeShow(item)).toBeNull()
    expect(warn).toHaveBeenCalledOnce()
  })

  it('keeps a null rating without a warning', () => {
    const warn = spyWarn()
    expect(normalizeShow(makeShow(1, null))).toMatchObject({ rating: { average: null } })
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['average is non-numeric text', { rating: { average: 'abc' } }],
    ['average is empty text', { rating: { average: ' ' } }],
    ['average uses a decimal comma', { rating: { average: '8,5' } }],
    ['average is Infinity', { rating: { average: Number.POSITIVE_INFINITY } }],
    ['average is above 10', { rating: { average: 42 } }],
    ['average is below 0', { rating: { average: -1 } }],
    ['average is hex text', { rating: { average: '0x10' } }],
    ['average is exponent text', { rating: { average: '1e2' } }],
    ['average is in-range hex text', { rating: { average: '0x5' } }],
    ['average is in-range exponent text', { rating: { average: '5e0' } }],
    ['average is text above 10', { rating: { average: '42' } }],
    ['average is "Infinity" text', { rating: { average: 'Infinity' } }],
    ['average is missing', { rating: {} }],
    ['rating is null', { rating: null }],
    ['rating is missing', { rating: undefined }],
  ])('sets the rating to null and warns when %s', (_case, override) => {
    const warn = spyWarn()
    expect(normalizeShow({ ...makeShow(4, 8), ...override })).toMatchObject({
      rating: { average: null },
    })
    expect(warn).toHaveBeenCalledWith('TVmaze: show 4 has invalid rating; used defaults')
  })

  it.each([0, 10, 7.3])('keeps a numeric rating %s in the 0..10 range', (rating) => {
    const warn = spyWarn()
    expect(normalizeShow(makeShow(1, rating))).toMatchObject({ rating: { average: rating } })
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['8.5', 8.5],
    [' 9 ', 9],
    ['10', 10],
  ])('converts a numeric text rating %j to a number and warns', (text, number) => {
    const warn = spyWarn()
    expect(normalizeShow({ ...makeShow(4, 8), rating: { average: text } })).toMatchObject({
      rating: { average: number },
    })
    expect(warn).toHaveBeenCalledWith(
      `TVmaze: show 4 has a text rating "${text}"; converted to a number`,
    )
  })

  it('corrects genres, premiered and image and names them in a warning', () => {
    const warn = spyWarn()
    const result = normalizeShow({
      ...makeShow(7, 8),
      genres: ['Drama', 3],
      premiered: 2010,
      image: { medium: null },
    })
    expect(result).toMatchObject({ id: 7, genres: ['Drama'], premiered: null, image: null })
    expect(warn).toHaveBeenCalledWith(
      'TVmaze: show 7 has invalid genres, premiered, image; used defaults',
    )
  })

  it('keeps a null status and a null summary without a warning', () => {
    const warn = spyWarn()
    const show = { ...makeShow(1, 8), status: null, summary: null }
    expect(normalizeShow(show)).toEqual(show)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(['', '  ', 5, { text: 'x' }, undefined])(
    'sets status and summary to null and warns when they are %j',
    (value) => {
      const warn = spyWarn()
      const show = { ...makeShow(9, 8), status: value, summary: value }
      expect(normalizeShow(show)).toMatchObject({ status: null, summary: null })
      expect(warn).toHaveBeenCalledWith(
        'TVmaze: show 9 has invalid status, summary; used defaults',
      )
    },
  )

  it('drops blank genres and warns', () => {
    const warn = spyWarn()
    const show = { ...makeShow(9, 8), genres: ['Drama', '', ' '] }
    expect(normalizeShow(show)).toMatchObject({ genres: ['Drama'] })
    expect(warn).toHaveBeenCalledWith('TVmaze: show 9 has invalid genres; used defaults')
  })

  it('accepts an http(s) url in any letter case', () => {
    const warn = spyWarn()
    const show = { ...makeShow(1, 8), url: 'HTTPS://www.tvmaze.com/shows/1' }
    expect(normalizeShow(show)).toMatchObject({ url: 'HTTPS://www.tvmaze.com/shows/1' })
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(['', 'poster.jpg', '/images/p.jpg', 'javascript:alert(1)'])(
    'drops a poster with a non-http(s) medium url %j and warns',
    (medium) => {
      const warn = spyWarn()
      const show = { ...makeShow(5, 8), image: { medium, original: medium } }
      expect(normalizeShow(show)).toMatchObject({ image: null })
      expect(warn).toHaveBeenCalledWith('TVmaze: show 5 has invalid image; used defaults')
    },
  )

  it.each(['unknown', '', '20-10-05', 'TBA 2025'])(
    'drops a premiered value %j that does not start with a 4-digit year and warns',
    (premiered) => {
      const warn = spyWarn()
      expect(normalizeShow({ ...makeShow(6, 8), premiered })).toMatchObject({ premiered: null })
      expect(warn).toHaveBeenCalledWith('TVmaze: show 6 has invalid premiered; used defaults')
    },
  )

  it.each(['2010-05-01', '1999'])('keeps a premiered value %j that starts with a year', (premiered) => {
    const warn = spyWarn()
    expect(normalizeShow({ ...makeShow(6, 8), premiered })).toMatchObject({ premiered })
    expect(warn).not.toHaveBeenCalled()
  })

  it('uses medium as original when original is not an http(s) url, and warns', () => {
    const warn = spyWarn()
    const medium = 'https://example.test/m.jpg'
    const show = { ...makeShow(8, 8), image: { medium, original: null } }
    expect(normalizeShow(show)).toMatchObject({ image: { medium, original: medium } })
    expect(warn).toHaveBeenCalledWith('TVmaze: show 8 has invalid image.original; used defaults')
  })

  it('keeps only medium and original in the image object', () => {
    const image = {
      medium: 'https://example.test/m.jpg',
      original: 'https://example.test/o.jpg',
      extra: 'x',
    }
    const result = normalizeShow({ ...makeShow(9, 8), image })
    expect(result?.image).toEqual({ medium: image.medium, original: image.original })
  })
})

describe('fetchTopShows', () => {
  // A fetch that never answers, but rejects with the signal's reason on abort, like real fetch.
  function stalledFetch() {
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal
          if (signal?.aborted) reject(signal.reason)
          signal?.addEventListener('abort', () => reject(signal.reason))
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
  }

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('rejects with a TimeoutError when the server does not answer in time', async () => {
    stalledFetch()
    await expect(fetchTopShows(undefined, 20)).rejects.toMatchObject({ name: 'TimeoutError' })
  })

  it('still rejects with an AbortError when the caller aborts first', async () => {
    stalledFetch()
    const controller = new AbortController()
    const result = fetchTopShows(controller.signal, 10_000)
    controller.abort()
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('works in browsers without AbortSignal.any and AbortSignal.timeout', async () => {
    vi.stubGlobal('AbortSignal', Object.assign(Object.create(AbortSignal), { any: undefined, timeout: undefined }))
    const shows = [makeShow(1, 9), makeShow(2, 8)]
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(shows))))
    await expect(fetchTopShows()).resolves.toHaveLength(2)

    stalledFetch()
    await expect(fetchTopShows(undefined, 20)).rejects.toMatchObject({ name: 'TimeoutError' })
  })

  it('aborts at once when the caller signal is already aborted', async () => {
    stalledFetch()
    const controller = new AbortController()
    controller.abort()
    await expect(fetchTopShows(controller.signal, 10_000)).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('clears the timer and the abort listener after the request ends', async () => {
    vi.useFakeTimers()
    try {
      vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([makeShow(1, 9)]))))
      const controller = new AbortController()
      const removeListener = vi.spyOn(controller.signal, 'removeEventListener')
      await fetchTopShows(controller.signal, 10_000)
      expect(vi.getTimerCount()).toBe(0)
      expect(removeListener).toHaveBeenCalledWith('abort', expect.any(Function))
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('searchShows', () => {
  function mockFetch(response: Response) {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(response))
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('trims and encodes the query in the URL', async () => {
    const fetchMock = mockFetch(Response.json([]))
    await searchShows('  Breaking Bad & Co ')
    expect(fetchMock.mock.calls[0][0]).toBe(`${SEARCH_URL}?q=Breaking%20Bad%20%26%20Co`)
  })

  it('unwraps the show of each result and keeps the API order, unrated shows included', async () => {
    mockFetch(
      Response.json([
        { score: 0.9, show: makeShow(3, 6) },
        { score: 0.8, show: makeShow(1, null) },
        { score: 0.7, show: makeShow(2, 9) },
      ]),
    )
    const result = await searchShows('show')
    expect(result.map((s) => s.id)).toEqual([3, 1, 2])
    expect(result[1].rating.average).toBeNull()
  })

  it('skips bad results and warns', async () => {
    const warn = spyWarn()
    mockFetch(Response.json([null, { score: 1, show: null }, { score: 1, show: makeShow(5, 7) }]))
    const result = await searchShows('show')
    expect(result.map((s) => s.id)).toEqual([5])
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('rejects when the API returns non-array JSON', async () => {
    mockFetch(Response.json({ error: 'unexpected' }))
    await expect(searchShows('show')).rejects.toThrow(
      'TVmaze returned unexpected data: expected an array of search results',
    )
  })

  it('rejects when the API returns HTTP 500', async () => {
    mockFetch(new Response('error', { status: 500 }))
    await expect(searchShows('show')).rejects.toThrow('TVmaze request failed: HTTP 500')
  })

  describe('when the API answers HTTP 429 (rate limit)', () => {
    // Answers with the given statuses in turn; the last one repeats.
    function mockStatuses(...statuses: number[]) {
      let call = 0
      const fetchMock = vi.fn((_url: string, _init?: RequestInit) => {
        const status = statuses[Math.min(call, statuses.length - 1)]
        call += 1
        return Promise.resolve(
          status === 200
            ? Response.json([{ score: 1, show: makeShow(1, 8) }])
            : new Response('error', { status }),
        )
      })
      vi.stubGlobal('fetch', fetchMock)
      return fetchMock
    }

    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('waits, repeats the request and returns the shows', async () => {
      const fetchMock = mockStatuses(429, 200)
      const result = searchShows('show')
      await vi.advanceTimersByTimeAsync(2_900)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(200)
      expect((await result).map((s) => s.id)).toEqual([1])
      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('rejects after two repeats', async () => {
      const fetchMock = mockStatuses(429)
      const expectation = expect(searchShows('show')).rejects.toThrow(
        'TVmaze request failed: HTTP 429',
      )
      await vi.advanceTimersByTimeAsync(10_000)
      await expectation
      expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('stops waiting and sends no more requests when the caller aborts', async () => {
      const fetchMock = mockStatuses(429)
      const controller = new AbortController()
      const expectation = expect(searchShows('show', controller.signal)).rejects.toMatchObject({
        name: 'AbortError',
      })
      await vi.advanceTimersByTimeAsync(1_000)
      controller.abort()
      await expectation
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(10_000)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
  })
})
