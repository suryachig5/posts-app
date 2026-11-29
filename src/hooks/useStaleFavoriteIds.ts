import { useEffect, useState } from 'react'

import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'

import type { Favorite } from '../store/favorites'

/** Returns off-feed favorites with missing or expired counts and checks again at the next expiry. */
export function useStaleFavoriteIds(
  favorites: readonly Favorite[],
  feedIds: ReadonlySet<number>,
) {
  const [now, setNow] = useState(Date.now)
  const staleIds: number[] = []
  let nextExpiry = Infinity

  for (const { id, commentCount } of favorites) {
    if (feedIds.has(id)) continue

    const expiresAt = (commentCount?.updatedAt ?? 0) + QUERY_STALE_TIME_MS
    if (!commentCount || expiresAt <= now) {
      staleIds.push(id)
    } else {
      nextExpiry = Math.min(nextExpiry, expiresAt)
    }
  }

  useEffect(() => {
    if (nextExpiry === Infinity) return
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.max(0, nextExpiry - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [nextExpiry])

  return staleIds
}
