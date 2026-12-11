import { useEffect, useRef } from 'react'
import { EmptyState } from './components/EmptyState'
import { ErrorMessage } from './components/ErrorMessage'
import { LoadingIndicator } from './components/LoadingIndicator'
import { ShowCard } from './components/ShowCard'
import { useTopShows } from './hooks/useTopShows'

export default function App() {
  const state = useTopShows()

  let announcement = ''
  if (state.status === 'loading') announcement = 'Завантаження серіалів…'
  if (state.status === 'success' && state.shows.length === 0) announcement = 'Серіалів не знайдено.'

  // Screen readers often skip a live region that appears together with its text.
  // React renders the region empty; the effect writes the text after it is in the DOM.
  const liveRegionRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (liveRegionRef.current) liveRegionRef.current.textContent = announcement
  }, [announcement])

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Каталог серіалів</h1>

        <p ref={liveRegionRef} role="status" className="sr-only" />

        {state.status === 'loading' && <LoadingIndicator />}
        {state.status === 'error' && <ErrorMessage />}
        {state.status === 'success' && state.shows.length === 0 && <EmptyState />}
        {state.status === 'success' && state.shows.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {state.shows.map((show) => (
              <ShowCard key={show.id} show={show} />
            ))}
          </ul>
        )}
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-sm text-slate-500">
        Дані:{' '}
        <a
          href="https://www.tvmaze.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-700"
        >
          TVmaze
        </a>{' '}
        (CC BY-SA 4.0)
      </footer>
    </div>
  )
}
