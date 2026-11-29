import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { useDebouncedSearch } from './useDebouncedSearch'

it('should publish only the final term after half a second without typing', () => {
  vi.useFakeTimers()
  try {
    const { result, rerender } = renderHook(useDebouncedSearch, {
      initialProps: '',
    })

    rerender('q')
    act(() => vi.advanceTimersByTime(300))
    rerender('qu')
    act(() => vi.advanceTimersByTime(300))
    rerender('qui')
    act(() => vi.advanceTimersByTime(499))
    expect(result.current).toBe('')

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('qui')
  } finally {
    vi.useRealTimers()
  }
})
