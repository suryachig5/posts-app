import { useEffect, useState } from 'react'

const searchDelayMs = 500

/** Waits for a pause in typing before updating the server search term. */
export function useDebouncedSearch(search: string) {
  const [value, setValue] = useState(search)

  useEffect(() => {
    if (search === value) return
    const timer = window.setTimeout(() => setValue(search), searchDelayMs)
    return () => window.clearTimeout(timer)
  }, [search, value])

  return value
}
