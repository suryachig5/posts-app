import { POSTS_PAGE_SIZE } from '../constants/feedLimits'
import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'

import type { Comment } from '../api/posts'
import type { SavedCommentCount } from '../store/favorites'

interface CommentBatchPlan {
  pageIds: readonly (readonly number[])[]
  staleIds: readonly number[]
  favoriteIds: ReadonlySet<number>
}

interface CommentBatch {
  postIds: readonly number[]
  refetchInterval: number | false
}

/** Counts the comments in the passed batch by post ID. */
export function countCommentsByPost(comments: readonly Comment[]) {
  const counts = new Map<number, number>()
  for (const { postId } of comments) {
    counts.set(postId, (counts.get(postId) ?? 0) + 1)
  }
  return counts
}

/**
 * Plans one request per nonempty feed page and groups stale off-feed favorites
 * into page-sized requests. Feed pages containing favorites refresh periodically.
 */
export function planCommentBatches({
  pageIds,
  staleIds,
  favoriteIds,
}: CommentBatchPlan) {
  const batches: CommentBatch[] = pageIds
    .filter((ids) => ids.length > 0)
    .map((postIds) => ({
      postIds,
      refetchInterval: postIds.some((id) => favoriteIds.has(id))
        ? QUERY_STALE_TIME_MS
        : false,
    }))

  for (let start = 0; start < staleIds.length; start += POSTS_PAGE_SIZE) {
    batches.push({
      postIds: staleIds.slice(start, start + POSTS_PAGE_SIZE),
      refetchInterval: false,
    })
  }

  return batches
}

/** Returns the newer count, preferring the current result when timestamps match. */
export function resolveCount(
  current: SavedCommentCount | undefined,
  saved: SavedCommentCount | undefined,
) {
  return current && current.updatedAt >= (saved?.updatedAt ?? 0)
    ? current.count
    : saved?.count
}
