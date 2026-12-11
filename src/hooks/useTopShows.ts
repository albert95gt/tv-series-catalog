import { useEffect, useState } from 'react'
import { fetchTopShows, type RatedShow } from '../api/tvmaze'

export type TopShowsState =
  | { status: 'loading' }
  | { status: 'success'; shows: RatedShow[] }
  | { status: 'error'; error: Error }

export function useTopShows(): TopShowsState {
  const [state, setState] = useState<TopShowsState>({ status: 'loading' })

  useEffect(() => {
    // Abort on unmount; StrictMode runs the effect twice in development.
    const controller = new AbortController()

    fetchTopShows(controller.signal)
      .then((shows) => setState({ status: 'success', shows }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error('Failed to load TV shows:', error)
        setState({
          status: 'error',
          error: error instanceof Error ? error : new Error(String(error)),
        })
      })

    return () => controller.abort()
  }, [])

  return state
}
