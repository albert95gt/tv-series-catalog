// Visual only. The screen reader announcement comes from the live region in App.
export function LoadingIndicator() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center gap-3 py-16 text-slate-600 dark:text-slate-300">
      <span className="size-10 animate-spin rounded-full border-4 border-slate-300 border-t-indigo-600 dark:border-slate-700 dark:border-t-indigo-400" />
      <span>Завантаження серіалів…</span>
    </div>
  )
}
