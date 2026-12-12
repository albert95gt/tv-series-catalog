import type { Show } from '../api/tvmaze'

const ratingFormat = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function formatRating(rating: number): string {
  return ratingFormat.format(rating)
}

interface ShowCardProps {
  show: Show
}

export function ShowCard({ show }: ShowCardProps) {
  const year = show.premiered ? show.premiered.slice(0, 4) : null

  return (
    <li>
      <a
        href={show.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-full flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-slate-900 dark:ring-slate-700 dark:hover:ring-slate-500 dark:focus-visible:outline-indigo-400"
      >
        {show.image ? (
          <img
            src={show.image.medium}
            // Decorative: the show name is already in the link text below.
            alt=""
            loading="lazy"
            className="aspect-[2/3] w-full object-cover"
          />
        ) : (
          <div className="flex aspect-[2/3] w-full items-center justify-center bg-slate-200 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Немає постера
          </div>
        )}
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h2 className="font-semibold leading-snug text-slate-900 dark:text-slate-100">{show.name}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {show.rating.average === null ? (
              'Немає рейтингу'
            ) : (
              <>
                <span className="sr-only">Рейтинг </span>
                <span aria-hidden="true">★ </span>
                {formatRating(show.rating.average)}
              </>
            )}
            {year && <span> · {year}</span>}
          </p>
          {show.genres.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{show.genres.join(', ')}</p>
          )}
        </div>
      </a>
    </li>
  )
}
