// Visual only. The screen reader announcement comes from the live region in App.
export function EmptyState() {
  return (
    <p aria-hidden="true" className="py-16 text-center text-slate-600 dark:text-slate-300">
      Серіалів не знайдено.
    </p>
  )
}
