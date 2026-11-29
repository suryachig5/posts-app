import { useEffect, useState } from 'react'

const searchDelayMs = 500

/**
 * Returns the passed search term after it stays unchanged for 500 ms, so typing does
 * not start a request for every keystroke.
 */
export function useDebouncedSearch(search: string) {
  const [value, setValue] = useState(search)

  useEffect(() => {
    if (search === value) return
    const timer = window.setTimeout(() => setValue(search), searchDelayMs)
    return () => window.clearTimeout(timer)
  }, [search, value])

  return value
}
