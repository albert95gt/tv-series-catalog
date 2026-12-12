import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom 31 has <dialog> without showModal() and close(). This stand-in covers only
// the open state and the close event. Esc, focus and the backdrop need a real browser.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  if (!this.open) return
  this.open = false
  this.dispatchEvent(new Event('close'))
}

// Vitest globals are off, so Testing Library does not clean up by itself.
afterEach(() => {
  cleanup()
})
