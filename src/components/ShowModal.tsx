import { type MouseEvent, type PointerEvent, type ReactNode, useEffect, useId, useRef } from 'react'
import type { Show } from '../api/tvmaze'
import { formatPremiered, formatRating } from '../format'

const STATUS_TEXT = new Map([
  ['Ended', 'Завершено'],
  ['Running', 'Виходить'],
  ['To Be Determined', 'Ще не визначено'],
  ['In Development', 'У розробці'],
])

// Tags that start or end a line. Without a break here, words of two blocks would join.
const BLOCK_TAG = /<\/?(?:p|br|div|ul|ol|li|h[1-6]|blockquote)\b[^>]*>/gi

// TVmaze summaries are HTML. Only their text is used, so no markup from the API
// gets into the page. Returns an empty array when there is no text.
function summaryParagraphs(html: string): string[] {
  const withBreaks = html.replace(/\s+/g, ' ').replace(BLOCK_TAG, '\n')
  const text = new DOMParser().parseFromString(withBreaks, 'text/html').body.textContent ?? ''
  return text
    .split('\n')
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '')
}

// The window opens and closes on the first click of a double click. The next click then
// lands on a different element under the pointer, which the user did not aim at.
// Stops those clicks (detail > 1) for the whole page, until the next separate click.
// It lives on window, because it must outlast the closed modal.
function ignoreRestOfDoubleClick() {
  function handleNextClick(event: globalThis.MouseEvent) {
    if (event.detail > 1) {
      event.preventDefault()
      event.stopPropagation()
    } else {
      window.removeEventListener('click', handleNextClick, true)
    }
  }
  window.addEventListener('click', handleNextClick, true)
}

interface ShowModalProps {
  show: Show
  onClose: () => void
}

export function ShowModal({ show, onClose }: ShowModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressStartedOnBackdrop = useRef(false)

  // No cleanup: in StrictMode the effect runs twice, and close() there would fire
  // the close event and shut the window right after it opens.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    // Measured before opening: index.css hides the page scrollbar of an open dialog.
    const root = document.documentElement
    root.style.setProperty('--scrollbar-width', `${window.innerWidth - root.clientWidth}px`)
    dialog.showModal()
    ignoreRestOfDoubleClick()
  }, [])

  function closeByClick() {
    dialogRef.current?.close()
    ignoreRestOfDoubleClick()
  }

  // The content covers the whole dialog box, so an event on the dialog itself
  // comes from the backdrop.
  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    pressStartedOnBackdrop.current = event.target === event.currentTarget
  }

  // Selecting text and releasing the mouse outside also gives a click on the dialog.
  // It must not close the window, so the press has to start on the backdrop too.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (pressStartedOnBackdrop.current && event.target === event.currentTarget) closeByClick()
  }

  // Only fields with a value get here, so the window has no empty rows.
  const fields: { label: string; value: ReactNode }[] = []
  if (show.rating.average !== null) {
    fields.push({
      label: 'Рейтинг',
      value: (
        <>
          <span aria-hidden="true">★ </span>
          {formatRating(show.rating.average)}
        </>
      ),
    })
  }
  if (show.genres.length > 0) fields.push({ label: 'Жанри', value: show.genres.join(', ') })
  if (show.premiered) fields.push({ label: "Дата прем'єри", value: formatPremiered(show.premiered) })
  if (show.status) {
    fields.push({ label: 'Статус', value: STATUS_TEXT.get(show.status) ?? show.status })
  }
  const summary = show.summary ? summaryParagraphs(show.summary) : []
  if (summary.length > 0) {
    fields.push({
      label: 'Опис',
      value: (
        // TVmaze summaries are in English; the page language is Ukrainian.
        <div lang="en" className="space-y-2">
          {summary.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ),
    })
  }

  return (
    // Esc, the close button and the backdrop all end in the native close event.
    // Closing the dialog natively also returns the focus to the card.
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl flex-col overflow-hidden rounded-lg bg-white text-slate-900 shadow-xl backdrop:bg-slate-950/70 open:flex dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 dark:border-slate-700">
        <h2 id={titleId} className="min-w-0 text-2xl font-bold leading-snug wrap-anywhere">
          {show.name}
        </h2>
        <button
          type="button"
          aria-label="Закрити"
          onClick={closeByClick}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-2xl leading-none text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:focus-visible:outline-indigo-400"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>

      {/* Focusable, so the arrow keys can scroll a long summary in every browser.
          The outline is inset, because the dialog cuts off anything outside its box. */}
      <div
        role="region"
        aria-label="Інформація про серіал"
        tabIndex={0}
        className="flex min-h-0 flex-col gap-4 overflow-y-auto rounded-b-lg p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 sm:flex-row sm:gap-6 dark:focus-visible:outline-indigo-400"
      >
        {show.image && (
          <img
            src={show.image.medium}
            // Decorative: the show name is in the heading above.
            alt=""
            className="aspect-[2/3] w-40 shrink-0 self-center rounded-lg object-cover sm:w-52 sm:self-start"
          />
        )}
        <div className="min-w-0 flex-1 space-y-4">
          {fields.length > 0 && (
            <dl className="space-y-3">
              {fields.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <a
            href={show.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-sm text-indigo-700 underline hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-300 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-400"
          >
            Відкрити на TVmaze
          </a>
        </div>
      </div>
    </dialog>
  )
}
