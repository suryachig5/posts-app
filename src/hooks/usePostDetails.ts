import { useEffect } from 'react'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { fetchComments, fetchIndividualPost } from '../api/posts'
import { commentKeys, postKeys } from '../api/queryKeys'
import { useFavorites } from '../store/favorites'

import type { Post, PostsPageResponse } from '../api/posts'
import type { InfiniteData, QueryClient } from '@tanstack/react-query'

/**
 * Loads the post and its comments independently. Reuses the cached feed post and
 * the per-post comment query, then saves the latest count for a favorite.
 */
export function usePostDetails(postId: number) {
  const client = useQueryClient()
  const enabled = Number.isFinite(postId)
  const pagedPost = enabled ? findCachedPagedPost(client, postId) : undefined

  const post = useQuery({
    queryKey: postKeys.detail(postId),
    enabled,
    refetchOnMount: false,
    initialData: pagedPost?.data,
    initialDataUpdatedAt: pagedPost?.updatedAt,
    queryFn: ({ signal }) => fetchIndividualPost(postId, signal),
  })

  const comments = useQuery({
    queryKey: commentKeys.byPost(postId),
    enabled,
    queryFn: ({ signal }) => fetchComments({ postIds: [postId], signal }),
  })
  const saved = useFavorites((state) =>
    state.favorites.some(({ id }) => id === postId),
  )
  const { data: commentData, dataUpdatedAt } = comments

  useEffect(() => {
    if (saved && commentData) {
      useFavorites
        .getState()
        .saveCommentCounts(
          new Map([
            [postId, { count: commentData.length, updatedAt: dataUpdatedAt }],
          ]),
        )
    }
  }, [saved, postId, commentData, dataUpdatedAt])

  return { post, comments, enabled }
}

function findCachedPagedPost(client: QueryClient, postId: number) {
  let match: { data: Post; updatedAt: number } | undefined

  for (const [key, result] of client.getQueriesData<
    InfiniteData<PostsPageResponse>
  >({
    queryKey: postKeys.pages(),
  })) {
    const data = result?.pages
      .flatMap((page) => page.posts)
      .find((post) => post.id === postId)
    const updatedAt = client.getQueryState(key)?.dataUpdatedAt ?? 0
    if (data && (!match || updatedAt > match.updatedAt)) {
      match = { data, updatedAt }
    }
  }

  return match
}
