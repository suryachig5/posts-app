import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Tracks when the toolbar pins and when to show its compact title. Realigns the results
 * below the toolbar if a filter change leaves them behind it.
 */
export function useStickyControls(
  search: string,
  favoritesOnly: boolean,
  userId: number | null,
  resultsLoading: boolean,
) {
  const controlsRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLDivElement>(null)
  const controlsMarkerRef = useRef<HTMLDivElement>(null)
  const [showCompactTitle, setShowCompactTitle] = useState(false)
  const [controlsPinned, setControlsPinned] = useState(false)

  useEffect(() => {
    const heading = headingRef.current
    const marker = controlsMarkerRef.current
    if (!heading || !marker) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const aboveViewport =
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 0
        if (entry.target === heading) setShowCompactTitle(aboveViewport)
        else setControlsPinned(aboveViewport)
      }
    })
    observer.observe(heading)
    observer.observe(marker)
    return () => observer.disconnect()
  }, [])

  const previousFilters = useRef({ search, favoritesOnly, userId })
  const alignResultsAfterLoad = useRef(false)

  useLayoutEffect(() => {
    const previous = previousFilters.current
    previousFilters.current = { search, favoritesOnly, userId }
    const filtersChanged =
      previous.search !== search ||
      previous.favoritesOnly !== favoritesOnly ||
      previous.userId !== userId
    const alignAfterLoad = !resultsLoading && alignResultsAfterLoad.current

    if (!filtersChanged && !alignAfterLoad) return

    const controls = controlsRef.current
    const results = resultsRef.current
    if (!controls || !results) return

    const offset = results.getBoundingClientRect().top - controls.offsetHeight
    if (filtersChanged && resultsLoading && (offset < -1 || controlsPinned)) {
      alignResultsAfterLoad.current = true
    }

    if (!resultsLoading) alignResultsAfterLoad.current = false

    const needsAlignment = alignAfterLoad ? Math.abs(offset) > 1 : offset < -1
    if (needsAlignment) {
      window.scrollTo({ top: window.scrollY + offset, behavior: 'instant' })
    }
  }, [search, favoritesOnly, userId, resultsLoading, controlsPinned])
  return {
    controlsRef,
    resultsRef,
    headingRef,
    controlsMarkerRef,
    showCompactTitle,
    controlsPinned,
  }
}
