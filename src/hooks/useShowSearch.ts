import { useEffect, useState } from 'react'
import { searchShows, type Show } from '../api/tvmaze'

// Wait for a pause in typing, so each keystroke does not send a request.
// 500 ms keeps one tab within the TVmaze limit: 20 calls per 10 seconds.
export const SEARCH_DEBOUNCE_MS = 500

export type ShowSearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; shows: Show[] }
  | { status: 'error'; error: Error }

type SearchResult = Extract<ShowSearchState, { status: 'success' | 'error' }>

export function useShowSearch(query: string): { search: ShowSearchState; retry: () => void } {
  // The last finished search, with the query it belongs to.
  const [last, setLast] = useState<{ query: string; result: SearchResult } | null>(null)
  const trimmed = query.trim()

  // A new query drops the cached result during render, so returning to an earlier
  // query shows loading until its new request ends, not the old result or error.
  const [resultQuery, setResultQuery] = useState(trimmed)
  if (resultQuery !== trimmed) {
    setResultQuery(trimmed)
    setLast(null)
  }

  // A new attempt runs the effect again for the same query.
  const [attempt, setAttempt] = useState(0)
  const retry = () => {
    setLast(null)
    setAttempt((n) => n + 1)
  }

  useEffect(() => {
    if (trimmed === '') return

    // Abort on a new query or unmount, so an old response never replaces a newer one.
    const controller = new AbortController()
    const timer = setTimeout(() => {
      searchShows(trimmed, controller.signal)
        .then((shows) => {
          if (controller.signal.aborted) return
          setLast({ query: trimmed, result: { status: 'success', shows } })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          console.error('Failed to search TV shows:', error)
          setLast({
            query: trimmed,
            result: {
              status: 'error',
              error: error instanceof Error ? error : new Error(String(error)),
            },
          })
        })
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed, attempt])

  if (trimmed === '') return { search: { status: 'idle' }, retry }
  // Results of an older query are not shown while the new one loads.
  if (last?.query !== trimmed) return { search: { status: 'loading' }, retry }
  return { search: last.result, retry }
}
