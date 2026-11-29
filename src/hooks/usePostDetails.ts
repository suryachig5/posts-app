import type {
  InfiniteData,
  QueryClient,
  QueryExecuteOptions,
  QueryKey,
} from '@tanstack/react-query'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import type { Post, PostsPageResponse } from '../api/posts'
import { fetchComments, fetchIndividualPost } from '../api/posts'
import { commentKeys, postKeys } from '../api/queryKeys'
import { commentsListOptions, postsListOptions } from './usePostsList'

/**
 * Returns separate queries for the post and its comments by post ID.
 * Reuses feed data when available and fetches missing data as needed.
 */
export function usePostDetails(postId: number) {
  const client = useQueryClient()
  const enabled = Number.isFinite(postId)
  const pagedPost = enabled ? findCachedPagedPost(client, postId) : undefined

  const post = useQuery({
    queryKey: postKeys.detail(postId),
    enabled,
    refetchOnMount: false,
    ...reuseFeedData(
      client,
      postsListOptions,
      (posts) => posts.find((entry) => entry.id === postId),
      (signal) => fetchIndividualPost(postId, signal),
      pagedPost,
    ),
  })

  const comments = useQuery({
    queryKey: commentKeys.byPost(postId),
    enabled,
    ...reuseFeedData(
      client,
      commentsListOptions,
      (comments) => comments.filter((comment) => comment.postId === postId),
      (signal) => fetchComments({ postId, signal }),
    ),
  })

  return { post, comments, enabled }
}

function reuseFeedData<Item, Detail, Key extends QueryKey>(
  client: QueryClient,
  feedOptions: QueryExecuteOptions<Item[], Error, Item[], Item[], Key>,
  selectDetail: (items: Item[]) => Detail | undefined,
  fetchDetail: (signal: AbortSignal) => Promise<Detail>,
  fallback?: { data: Detail; updatedAt: number },
) {
  const { queryKey } = feedOptions

  return {
    initialData: () => {
      const items = client.getQueryData<Item[]>(queryKey)
      const detail = items === undefined ? undefined : selectDetail(items)
      return detail ?? fallback?.data
    },
    initialDataUpdatedAt: () => {
      const state = client.getQueryState<Item[]>(queryKey)
      if (state?.data && selectDetail(state.data) !== undefined) {
        return state.dataUpdatedAt
      }
      return fallback?.updatedAt
    },
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      if (client.getQueryState(queryKey)?.fetchStatus === 'fetching') {
        const items = await client.query(feedOptions).catch(() => undefined)
        const detail = items === undefined ? undefined : selectDetail(items)

        if (detail !== undefined) return detail
      }

      return fetchDetail(signal)
    },
  }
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
