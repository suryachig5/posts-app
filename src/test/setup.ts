import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Use jsdom local storage to keep saved favorites isolated between test files.
vi.stubGlobal('localStorage', jsdom.window.localStorage)

Object.assign(globalThis, {
  IntersectionObserver: class {
    observe() {}
    disconnect() {}
  },
  scrollTo: vi.fn(),
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
