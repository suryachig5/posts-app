import { queryOptions, useQueries } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import type { PostsPageResponse } from '../api/posts'
import { fetchComments } from '../api/posts'
import { commentKeys } from '../api/queryKeys'
import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'
import type { Favorite, SavedCommentCount } from '../store/favorites'
import { useFavorites } from '../store/favorites'
import { POSTS_PAGE_SIZE } from './usePostsList'

/** Loads and caches the comments for an individual batch of posts. */
export function commentBatchOptions(postIds: readonly number[]) {
  return queryOptions({
    queryKey: commentKeys.batch(postIds),
    queryFn: ({ queryKey, signal }) =>
      fetchComments({ postIds: queryKey[2], signal }),
  })
}

interface FeedCommentsOptions {
  pages: PostsPageResponse[] | undefined
  favorites: Favorite[]
  showPostPages: boolean
  postsPending: boolean
}

/** Loads comment counts by feed page and refreshes missing or stale favorite counts. */
export function useFeedComments({
  pages,
  favorites,
  showPostPages,
  postsPending,
}: FeedCommentsOptions) {
  const pageIds = showPostPages
    ? (pages ?? []).map(({ posts }) => posts.map(({ id }) => id))
    : []
  const waitForPosts = showPostPages && postsPending
  const saveCommentCounts = useFavorites((state) => state.saveCommentCounts)
  const [now, setNow] = useState(Date.now)
  const feedIds = new Set(pageIds.flat())
  const offFeedFavorites = waitForPosts
    ? []
    : favorites.filter(({ id }) => !feedIds.has(id))
  const staleIds: number[] = []
  let nextExpiry = Infinity

  for (const { id, commentCount } of offFeedFavorites) {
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

  const favoriteIds = new Set(favorites.map(({ id }) => id))
  const batches = pageIds
    .filter((ids) => ids.length > 0)
    .map((ids) => ({
      ...commentBatchOptions(ids),
      refetchInterval: ids.some((id) => favoriteIds.has(id))
        ? QUERY_STALE_TIME_MS
        : (false as const),
    }))
  for (let start = 0; start < staleIds.length; start += POSTS_PAGE_SIZE) {
    batches.push({
      ...commentBatchOptions(staleIds.slice(start, start + POSTS_PAGE_SIZE)),
      refetchInterval: false,
    })
  }
  const queries = useQueries({ queries: batches })
  const counts = new Map<number, SavedCommentCount>()
  const failed = queries.filter((query) => query.isError && !query.data)
  const failedIds = new Set<number>()

  queries.forEach((query, index) => {
    const ids = batches[index].queryKey[2]
    if (query.isError && !query.data) ids.forEach((id) => failedIds.add(id))
    if (!query.data) return

    const batchCounts = new Map<number, number>()
    for (const { postId } of query.data) {
      batchCounts.set(postId, (batchCounts.get(postId) ?? 0) + 1)
    }
    for (const id of ids) {
      if (query.dataUpdatedAt > (counts.get(id)?.updatedAt ?? 0)) {
        counts.set(id, {
          count: batchCounts.get(id) ?? 0,
          updatedAt: query.dataUpdatedAt,
        })
      }
    }
  })

  useEffect(() => {
    saveCommentCounts(counts)
  })

  const savedCounts = new Map(
    favorites.map(({ id, commentCount }) => [id, commentCount]),
  )

  function getCount(postId: number) {
    const saved = savedCounts.get(postId)
    const current = counts.get(postId)
    return current && current.updatedAt >= (saved?.updatedAt ?? 0)
      ? current.count
      : saved?.count
  }

  return {
    getCount,
    hasFailed: (postId: number) =>
      failedIds.has(postId) && getCount(postId) === undefined,
    retry: failed.length
      ? {
          run: () => {
            void Promise.all(failed.map((query) => query.refetch()))
          },
          pending: failed.some((query) => query.isFetching),
        }
      : undefined,
  }
}
