import { queryOptions } from '@tanstack/react-query'

import { fetchComments } from '../api/posts'
import { commentKeys } from '../api/queryKeys'

/** Loads and caches the comments for an individual batch of posts. */
export function commentBatchOptions(postIds: readonly number[]) {
  return queryOptions({
    queryKey: commentKeys.batch(postIds),
    queryFn: ({ queryKey, signal }) =>
      fetchComments({ postIds: queryKey[2], signal }),
  })
}
