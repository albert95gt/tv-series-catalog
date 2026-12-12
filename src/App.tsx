import { useEffect, useRef, useState } from 'react'
import type { Show } from './api/tvmaze'
import { EmptyState } from './components/EmptyState'
import { ErrorMessage } from './components/ErrorMessage'
import { LoadingIndicator } from './components/LoadingIndicator'
import { ShowCard } from './components/ShowCard'
import { ShowModal } from './components/ShowModal'
import { ThemeToggle } from './components/ThemeToggle'
import { useShowSearch } from './hooks/useShowSearch'
import { useTopShows } from './hooks/useTopShows'

export default function App() {
  const [query, setQuery] = useState('')
  const [selectedShow, setSelectedShow] = useState<Show | null>(null)
  const topShows = useTopShows()
  const { search, retry } = useShowSearch(query)
  const searchInputRef = useRef<HTMLInputElement>(null)
  // An empty search field shows the top shows, already in memory: no new request.
  const state = search.status === 'idle' ? topShows : search

  function retrySearch() {
    retry()
    // The retry button disappears while loading; keep the keyboard focus on the page.
    searchInputRef.current?.focus()
  }

  let announcement = ''
  if (state.status === 'loading') announcement = 'Завантаження серіалів…'
  if (state.status === 'success' && state.shows.length === 0) announcement = 'Серіалів не знайдено.'
  // Search results change on every query, so their arrival is announced.
  // The top list on page load stays silent (Feature 1 decision).
  if (search.status === 'success' && search.shows.length > 0) {
    announcement = `Знайдено серіалів: ${search.shows.length}`
  }

  // Screen readers often skip a live region that appears together with its text.
  // React renders the region empty; the effect writes the text after it is in the DOM.
  const liveRegionRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (liveRegionRef.current) liveRegionRef.current.textContent = announcement
  }, [announcement])

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Каталог серіалів</h1>
          <ThemeToggle />
        </div>

        <div className="mb-6">
          <label htmlFor="show-search" className="sr-only">
            Пошук серіалу за назвою
          </label>
          <input
            ref={searchInputRef}
            id="show-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Назва серіалу"
            autoComplete="off"
            className="w-full max-w-md rounded-lg bg-white px-3 py-2 text-slate-900 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-400 dark:focus-visible:outline-indigo-400"
          />
        </div>

        <p ref={liveRegionRef} role="status" className="sr-only" />

        {state.status === 'loading' && <LoadingIndicator />}
        {state.status === 'error' &&
          (search.status === 'error' ? (
            // A reload would lose the query, so the search error does not advise it.
            <ErrorMessage message="Не вдалося виконати пошук." onRetry={retrySearch} />
          ) : (
            <ErrorMessage />
          ))}
        {state.status === 'success' && state.shows.length === 0 && <EmptyState />}
        {state.status === 'success' && state.shows.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {state.shows.map((show) => (
              <ShowCard key={show.id} show={show} onSelect={setSelectedShow} />
            ))}
          </ul>
        )}
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-sm text-slate-500 dark:text-slate-400">
        Дані:{' '}
        <a
          href="https://www.tvmaze.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-700 dark:hover:text-slate-200"
        >
          TVmaze
        </a>{' '}
        (CC BY-SA 4.0)
      </footer>
      {selectedShow && <ShowModal show={selectedShow} onClose={() => setSelectedShow(null)} />}
    </div>
  )
}
