import { afterEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../index.html?raw'

// Runs the real inline script from index.html, not a copy of it.
function runThemeScript(systemIsDark: boolean) {
  const page = new DOMParser().parseFromString(indexHtml, 'text/html')
  const code = page.querySelector('head script:not([src])')?.textContent
  if (!code) throw new Error('index.html has no inline theme script')
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' && systemIsDark,
  }))
  new Function(code)()
}

function isDark() {
  return document.documentElement.classList.contains('dark')
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

describe('theme script in index.html', () => {
  it('uses the saved dark theme when the system is light', () => {
    localStorage.setItem('theme', 'dark')
    runThemeScript(false)
    expect(isDark()).toBe(true)
  })

  it('uses the saved light theme when the system is dark', () => {
    localStorage.setItem('theme', 'light')
    runThemeScript(true)
    expect(isDark()).toBe(false)
  })

  it.each([true, false])('follows the system when nothing is saved (dark: %s)', (systemIsDark) => {
    runThemeScript(systemIsDark)
    expect(isDark()).toBe(systemIsDark)
  })

  it.each([true, false])('follows the system when the saved value is unknown (dark: %s)', (systemIsDark) => {
    localStorage.setItem('theme', 'blue')
    runThemeScript(systemIsDark)
    expect(isDark()).toBe(systemIsDark)
  })

  it.each([true, false])('follows the system when storage is blocked (dark: %s)', (systemIsDark) => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    runThemeScript(systemIsDark)
    expect(isDark()).toBe(systemIsDark)
  })
})
