import { act, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { useStickyControls } from './useStickyControls'

function StickyControlsFixture() {
  const { headingRef, controlsMarkerRef, showCompactTitle, controlsPinned } =
    useStickyControls('', false, null, false)

  return (
    <>
      <div ref={headingRef}>Posts</div>
      <div ref={controlsMarkerRef} data-testid="controls-marker" />
      <output>{`${showCompactTitle} / ${controlsPinned}`}</output>
    </>
  )
}

it('should track the title and toolbar marker independently', () => {
  const originalObserver = globalThis.IntersectionObserver
  const observe = vi.fn()
  const disconnect = vi.fn()
  type ObservedEntry = Pick<
    IntersectionObserverEntry,
    'target' | 'isIntersecting'
  > & {
    boundingClientRect: Pick<DOMRectReadOnly, 'bottom'>
  }
  let onIntersection!: (entries: ObservedEntry[]) => void

  globalThis.IntersectionObserver = class {
    constructor(callback: typeof onIntersection) {
      onIntersection = callback
    }

    observe = observe
    disconnect = disconnect
  } as unknown as typeof IntersectionObserver

  try {
    const { unmount } = render(<StickyControlsFixture />)
    const title = screen.getByText('Posts')
    const marker = screen.getByTestId('controls-marker')
    expect(observe.mock.calls).toEqual([[title], [marker]])

    act(() =>
      onIntersection([
        {
          target: title,
          isIntersecting: false,
          boundingClientRect: { bottom: -1 },
        },
      ]),
    )
    expect(screen.getByRole('status').textContent).toBe('true / false')

    act(() =>
      onIntersection([
        {
          target: title,
          isIntersecting: true,
          boundingClientRect: { bottom: 10 },
        },
        {
          target: marker,
          isIntersecting: false,
          boundingClientRect: { bottom: -1 },
        },
      ]),
    )
    expect(screen.getByRole('status').textContent).toBe('false / true')

    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  } finally {
    globalThis.IntersectionObserver = originalObserver
  }
})
