import { useState } from 'react'

// The script in index.html reads the same key and the same values before the first paint.
const STORAGE_KEY = 'theme'

export function useTheme() {
  // The script in index.html has already chosen the starting theme.
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggleTheme() {
    const nextIsDark = !isDark
    document.documentElement.classList.toggle('dark', nextIsDark)
    setIsDark(nextIsDark)
    try {
      localStorage.setItem(STORAGE_KEY, nextIsDark ? 'dark' : 'light')
    } catch (error) {
      // Storage can be blocked or full: the theme still works until the page reloads.
      console.warn('Failed to save the theme:', error)
    }
  }

  return { isDark, toggleTheme }
}
