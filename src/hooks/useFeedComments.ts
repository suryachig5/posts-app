import { useEffect } from 'react'

import { useQueries } from '@tanstack/react-query'

import { commentBatchOptions } from '../helpers/commentBatchOptions'
import {
  countCommentsByPost,
  planCommentBatches,
  resolveCount,
} from '../helpers/feedComments'
import { useFavorites } from '../store/favorites'
import { useStaleFavoriteIds } from './useStaleFavoriteIds'

import type { PostsPageResponse } from '../api/posts'
import type { Favorite, SavedCommentCount } from '../store/favorites'

interface FeedCommentsOptions {
  pages: PostsPageResponse[] | undefined
  favorites: Favorite[]
  showPostPages: boolean
  postsPending: boolean
}

/**
 * Fetches one comment batch per loaded post page and counts comments for each post in
 * the batch. Uses saved favorite counts while fetching missing or expired counts for
 * favorites outside those pages.
 */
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
  const feedIds = new Set(pageIds.flat())
  const staleIds = useStaleFavoriteIds(waitForPosts ? [] : favorites, feedIds)
  const favoriteIds = new Set(favorites.map(({ id }) => id))
  const batches = planCommentBatches({ pageIds, staleIds, favoriteIds }).map(
    ({ postIds, refetchInterval }) => ({
      ...commentBatchOptions(postIds),
      refetchInterval,
    }),
  )
  const queries = useQueries({ queries: batches })
  const counts = new Map<number, SavedCommentCount>()
  const failed = queries.filter((query) => query.isError && !query.data)
  const failedIds = new Set<number>()

  queries.forEach((query, index) => {
    const ids = batches[index].queryKey[2]
    if (query.isError && !query.data) ids.forEach((id) => failedIds.add(id))
    if (!query.data) return

    const batchCounts = countCommentsByPost(query.data)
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
    return resolveCount(counts.get(postId), savedCounts.get(postId))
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
