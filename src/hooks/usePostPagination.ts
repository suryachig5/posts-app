import { useEffect, useRef } from 'react'

interface PostPaginationOptions {
  enabled: boolean
  loadNextPage: () => void
}

/** Loads another page when the end of the results nears the viewport. */
export function usePostPagination(options: PostPaginationOptions) {
  const { enabled, loadNextPage } = options
  const endOfResultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const endOfResults = endOfResultsRef.current
    if (
      !enabled ||
      !endOfResults ||
      typeof IntersectionObserver === 'undefined'
    )
      return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          loadNextPage()
        }
      },
      { rootMargin: '0px 0px 240px' },
    )

    observer.observe(endOfResults)
    return () => observer.disconnect()
  }, [enabled, loadNextPage])

  return endOfResultsRef
}
