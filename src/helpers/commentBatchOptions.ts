import { queryOptions } from '@tanstack/react-query'

import { fetchComments } from '../api/posts'
import { commentKeys } from '../api/queryKeys'

/**
 * Builds the query key and fetch function for a group of posts. The feed and detail
 * page use the same options to share a cached or in-flight request.
 */
export function commentBatchOptions(postIds: readonly number[]) {
  return queryOptions({
    queryKey: commentKeys.batch(postIds),
    queryFn: ({ queryKey, signal }) =>
      fetchComments({ postIds: queryKey[2], signal }),
  })
}
