import { useEffect } from 'react'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { fetchComments, fetchIndividualPost } from '../api/posts'
import { commentKeys, postKeys } from '../api/queryKeys'
import { commentBatchOptions } from '../helpers/commentBatchOptions'
import { useFavorites } from '../store/favorites'

import type { Comment, Post, PostsPageResponse } from '../api/posts'
import type {
  InfiniteData,
  QueryClient,
  QueryExecuteOptions,
  QueryKey,
} from '@tanstack/react-query'

/**
 * Loads the post and its comments independently for the passed post ID. Reuses cached
 * or in-flight feed data when available and saves the latest count if the post is a
 * favorite.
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

  const batch = client
    .getQueryCache()
    .findAll({ queryKey: commentKeys.batches() })
    .filter((query) =>
      (query.queryKey[2] as readonly number[]).includes(postId),
    )
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)[0]
  const fetchDetailComments = (signal: AbortSignal) =>
    fetchComments({ postIds: [postId], signal })
  const comments = useQuery({
    queryKey: commentKeys.byPost(postId),
    enabled,
    ...(batch
      ? reuseFeedData(
          client,
          commentBatchOptions(batch.queryKey[2] as readonly number[]),
          (items: Comment[]) =>
            items.filter((comment) => comment.postId === postId),
          fetchDetailComments,
        )
      : { queryFn: ({ signal }) => fetchDetailComments(signal) }),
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

/**
 * Seeds a detail query from the matching feed result and keeps its fetch timestamp.
 * If the feed request is already running, wait for it before fetching separately.
 */
function reuseFeedData<Item, Detail, Key extends QueryKey>(
  client: QueryClient,
  feedOptions: QueryExecuteOptions<Item[], Error, Item[], Item[], Key>,
  selectDetail: (items: Item[]) => Detail | undefined,
  fetchDetail: (signal: AbortSignal) => Promise<Detail>,
) {
  const { queryKey } = feedOptions

  return {
    initialData: () => {
      const items = client.getQueryData<Item[]>(queryKey)
      const detail = items === undefined ? undefined : selectDetail(items)
      return detail
    },
    initialDataUpdatedAt: () => {
      const state = client.getQueryState<Item[]>(queryKey)
      if (state?.data && selectDetail(state.data) !== undefined) {
        return state.dataUpdatedAt
      }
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
