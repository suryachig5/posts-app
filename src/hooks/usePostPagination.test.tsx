import { act, render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { usePostPagination } from './usePostPagination'

type PaginationOptions = Parameters<typeof usePostPagination>[0]

function ResultsEnd(props: PaginationOptions) {
  const endOfResultsRef = usePostPagination(props)
  return <div ref={endOfResultsRef} />
}

it('should request the next page only when the end of the results intersects', () => {
  const originalObserver = globalThis.IntersectionObserver
  const observe = vi.fn()
  const disconnect = vi.fn()
  const loadNextPage = vi.fn()
  let onIntersection!: (
    entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[],
  ) => void

  globalThis.IntersectionObserver = class {
    constructor(callback: typeof onIntersection) {
      onIntersection = callback
    }

    observe = observe
    disconnect = disconnect
  } as unknown as typeof IntersectionObserver

  try {
    const { container, rerender, unmount } = render(
      <ResultsEnd enabled={false} loadNextPage={loadNextPage} />,
    )
    expect(observe).not.toHaveBeenCalled()

    rerender(<ResultsEnd enabled loadNextPage={loadNextPage} />)
    expect(observe).toHaveBeenCalledWith(container.firstElementChild)

    act(() => onIntersection([{ isIntersecting: false }]))
    expect(loadNextPage).not.toHaveBeenCalled()

    act(() => onIntersection([{ isIntersecting: true }]))
    expect(disconnect).toHaveBeenCalledOnce()
    expect(loadNextPage).toHaveBeenCalledOnce()

    unmount()
    expect(disconnect).toHaveBeenCalledTimes(2)
  } finally {
    globalThis.IntersectionObserver = originalObserver
  }
})
