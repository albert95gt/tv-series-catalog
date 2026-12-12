import { useTheme } from '../hooks/useTheme'

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      className="flex cursor-pointer items-center gap-2 rounded-lg text-sm text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-slate-300 dark:focus-visible:outline-indigo-400"
    >
      Темна тема
      {/* Forced colors mode (Windows contrast themes) replaces backgrounds and removes shadows.
          There the transparent border becomes visible, and the thumb uses a system color. */}
      <span
        aria-hidden="true"
        className="flex h-6 w-11 items-center rounded-full border border-transparent bg-slate-500 p-px transition-colors dark:bg-indigo-500"
      >
        <span className="size-5 rounded-full bg-white shadow-sm transition-transform dark:translate-x-5 forced-colors:bg-[ButtonText]" />
      </span>
    </button>
  )
}
