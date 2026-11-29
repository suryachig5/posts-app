import { queryOptions } from '@tanstack/react-query'

import { fetchComments } from '../api/posts'
import { commentKeys } from '../api/queryKeys'

import type { Comment } from '../api/posts'

/** Fetches a batch and caches each requested post's thread for the detail page. */
export function commentBatchOptions(postIds: readonly number[]) {
  return queryOptions({
    queryKey: commentKeys.batch(postIds),
    queryFn: async ({ client, queryKey, signal }) => {
      const ids = queryKey[2]
      const startedAt = Date.now()
      const comments = await fetchComments({ postIds: ids, signal })
      signal.throwIfAborted()

      const threads = new Map<number, Comment[]>(ids.map((id) => [id, []]))
      for (const comment of comments) {
        threads.get(comment.postId)?.push(comment)
      }

      const updatedAt = Date.now()
      for (const [id, thread] of threads) {
        const key = commentKeys.byPost(id)
        const cached = client.getQueryState(key)
        if (cached && cached.dataUpdatedAt >= startedAt) continue
        client.setQueryData(key, thread, { updatedAt })
      }

      return comments
    },
  })
}
