// TVmaze public API: https://www.tvmaze.com/api (no key, CORS enabled, CC BY-SA 4.0).
export const SHOWS_URL = 'https://api.tvmaze.com/shows?page=0'
export const SEARCH_URL = 'https://api.tvmaze.com/search/shows'
export const TOP_SHOWS_LIMIT = 20
// Without a limit a stalled connection would keep the loading indicator forever.
export const FETCH_TIMEOUT_MS = 15_000
// TVmaze allows at least 20 calls per 10 seconds per IP address. On HTTP 429 its
// docs say to repeat the request after a small pause.
const RATE_LIMIT_PAUSE_MS = 3_000
const RATE_LIMIT_RETRIES = 2

export interface Show {
  id: number
  name: string
  url: string
  genres: string[]
  premiered: string | null
  status: string | null
  // HTML from TVmaze: convert it to text before showing it.
  summary: string | null
  rating: { average: number | null }
  image: { medium: string; original: string } | null
}

export type RatedShow = Show & { rating: { average: number } }

function hasRating(show: Show): show is RatedShow {
  return show.rating?.average != null
}

export function selectTopRated(shows: Show[], limit: number): RatedShow[] {
  return shows
    .filter(hasRating)
    .sort((a, b) => b.rating.average - a.rating.average)
    .slice(0, limit)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value)
}

// Plain decimal only: Number() would also accept "0x10", "1e2" or "Infinity".
const DECIMAL_TEXT = /^\d+(\.\d+)?$/

function isRatingInRange(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 10
}

// TypeScript types do not check the response at runtime. Validate every item here,
// so one bad item cannot crash rendering, and warn so format changes stay visible.
// Returns null for an item without a usable id, name or url.
export function normalizeShow(item: unknown): Show | null {
  if (!isRecord(item)) {
    console.warn('TVmaze: skipped item that is not an object:', item)
    return null
  }

  const invalid: string[] = []
  if (typeof item.id !== 'number' || !Number.isFinite(item.id)) invalid.push('id')
  if (typeof item.name !== 'string' || item.name.trim() === '') invalid.push('name')
  if (!isHttpUrl(item.url)) invalid.push('url')
  if (invalid.length > 0) {
    console.warn(`TVmaze: skipped show with invalid ${invalid.join(', ')}:`, item)
    return null
  }

  const corrected: string[] = []

  let genres: string[] = []
  if (Array.isArray(item.genres)) {
    genres = item.genres.filter(isNonBlankString)
    if (genres.length !== item.genres.length) corrected.push('genres')
  } else {
    corrected.push('genres')
  }

  // The card shows the first 4 characters as the year, so they must be digits.
  let premiered: string | null = null
  if (typeof item.premiered === 'string' && /^\d{4}/.test(item.premiered)) premiered = item.premiered
  else if (item.premiered !== null) corrected.push('premiered')

  let status: string | null = null
  if (isNonBlankString(item.status)) status = item.status
  else if (item.status !== null) corrected.push('status')

  let summary: string | null = null
  if (isNonBlankString(item.summary)) summary = item.summary
  else if (item.summary !== null) corrected.push('summary')

  // Build the image from checked fields only; a bad original falls back to medium.
  let image: Show['image'] = null
  if (isRecord(item.image) && isHttpUrl(item.image.medium)) {
    const { medium, original } = item.image
    if (isHttpUrl(original)) {
      image = { medium, original }
    } else {
      image = { medium, original: medium }
      corrected.push('image.original')
    }
  } else if (item.image !== null) {
    corrected.push('image')
  }

  // TVmaze ratings are 0..10. A decimal text rating such as "8.5" is converted,
  // so the show still ranks by it. Any other value becomes null, so
  // selectTopRated leaves the show out.
  let average: number | null = null
  const ratingValue = isRecord(item.rating) ? item.rating.average : undefined
  if (typeof ratingValue === 'number' && isRatingInRange(ratingValue)) {
    average = ratingValue
  } else if (
    typeof ratingValue === 'string' &&
    DECIMAL_TEXT.test(ratingValue.trim()) &&
    isRatingInRange(Number(ratingValue))
  ) {
    average = Number(ratingValue)
    console.warn(`TVmaze: show ${item.id} has a text rating "${ratingValue}"; converted to a number`)
  } else if (ratingValue !== null) {
    corrected.push('rating')
  }

  if (corrected.length > 0) {
    console.warn(`TVmaze: show ${item.id} has invalid ${corrected.join(', ')}; used defaults`)
  }

  // Only checked fields: unchecked raw fields (network, _embedded, ...) stay out of state.
  // id, name and url passed the checks above, so the casts are safe.
  return {
    id: item.id as number,
    name: item.name as string,
    url: item.url as string,
    genres,
    premiered,
    status,
    summary,
    image,
    rating: { average },
  }
}

function isShow(value: Show | null): value is Show {
  return value !== null
}

// Resolves after the delay, or rejects with the signal's reason as soon as it aborts.
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  })
}

// Fetches a JSON array. One controller is aborted by the caller's signal or by the timeout.
// AbortSignal.any() would be shorter, but it needs Chrome 116 / Safari 17.4,
// newer than Vite's default build target (Chrome 111, Safari 16.4).
// The timeout also covers reading the body and the pauses after HTTP 429.
// On timeout it rejects with a TimeoutError, which the caller shows as a load error.
async function fetchJsonArray(
  url: string,
  signal: AbortSignal | undefined,
  timeoutMs: number,
  what: string,
): Promise<unknown[]> {
  const controller = new AbortController()
  const abortFromCaller = () => controller.abort(signal?.reason)
  if (signal?.aborted) abortFromCaller()
  else signal?.addEventListener('abort', abortFromCaller, { once: true })
  const timer = setTimeout(() => {
    controller.abort(new DOMException('TVmaze request timed out', 'TimeoutError'))
  }, timeoutMs)

  try {
    let response = await fetch(url, { signal: controller.signal })
    for (let retry = 0; response.status === 429 && retry < RATE_LIMIT_RETRIES; retry += 1) {
      await wait(RATE_LIMIT_PAUSE_MS, controller.signal)
      response = await fetch(url, { signal: controller.signal })
    }
    if (!response.ok) {
      throw new Error(`TVmaze request failed: HTTP ${response.status}`)
    }
    const data: unknown = await response.json()
    if (!Array.isArray(data)) {
      throw new Error(`TVmaze returned unexpected data: expected an array of ${what}`)
    }
    return data
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abortFromCaller)
  }
}

export async function fetchTopShows(
  signal?: AbortSignal,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<RatedShow[]> {
  const data = await fetchJsonArray(SHOWS_URL, signal, timeoutMs, 'shows')
  return selectTopRated(data.map(normalizeShow).filter(isShow), TOP_SHOWS_LIMIT)
}

// Each search result is { score, show }. TVmaze sorts by relevance; the order is kept.
function normalizeSearchResult(item: unknown): Show | null {
  if (!isRecord(item)) {
    console.warn('TVmaze: skipped search result that is not an object:', item)
    return null
  }
  return normalizeShow(item.show)
}

export async function searchShows(
  query: string,
  signal?: AbortSignal,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<Show[]> {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(query.trim())}`
  const data = await fetchJsonArray(url, signal, timeoutMs, 'search results')
  return data.map(normalizeSearchResult).filter(isShow)
}
