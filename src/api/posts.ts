import axios from 'axios'

import { API_BASE_URL } from '../constants/apiBaseUrl'
import { API_TIMEOUT_MS } from '../constants/queryTimes'
import {
  parseCommentsResponse,
  parseIndividualPostResponse,
  parsePostsResponse,
} from '../helpers/postResponseParsers'
import { parseUsersResponse } from '../helpers/userResponseParsers'

/**
 * A post as returned by the API, including the author ID used to look up the author
 * name.
 */
export interface Post {
  id: number
  userId: number
  title: string
  body: string
}

/**
 * A comment as returned by the API. The post ID links it to the discussion it belongs
 * to.
 */
export interface Comment {
  id: number
  postId: number
  name: string
  email: string
  body: string
}

export interface PostsPageResponse {
  posts: Post[]
  nextPage: number | undefined
}

interface FetchPostsByPageOptions {
  page: number
  limit: number
  search: string
  userId: number | null
  signal: AbortSignal
}

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
})

/**
 * Requests a page using the passed search and author filter. Returns the next page
 * number when the response indicates more posts are available.
 */
export async function fetchPostsByPage(
  options: FetchPostsByPageOptions,
): Promise<PostsPageResponse> {
  const { page, limit, search, userId, signal } = options
  const { data, headers } = await client.get<unknown>('/posts', {
    params: {
      _page: page,
      _limit: limit,
      q: search || undefined,
      userId: userId ?? undefined,
    },
    signal,
  })
  const posts = parsePostsResponse(data)
  const count = headers?.['x-total-count']
  const totalPostsCount =
    typeof count === 'string' && count.trim() ? Number(count) : NaN
  const hasMore =
    posts.length === limit &&
    (!Number.isSafeInteger(totalPostsCount) || page * limit < totalPostsCount)

  return { posts, nextPage: hasMore ? page + 1 : undefined }
}

/**
 * Fetches the user directory so the author filter can list users even when their posts
 * are outside the loaded pages.
 */
export async function fetchUsers({ signal }: { signal: AbortSignal }) {
  const { data } = await client.get<unknown>('/users', { signal })
  return parseUsersResponse(data)
}

/** Fetches the post for the passed ID and forwards the abort signal to the request. */
export async function fetchIndividualPost(postId: number, signal: AbortSignal) {
  const { data } = await client.get<unknown>(`/posts/${postId}`, { signal })
  return parseIndividualPostResponse(data, postId)
}

/**
 * Requests comments for the passed post IDs. Sends a separate postId parameter for each
 * value and skips the request when the list is empty.
 */
export async function fetchComments({
  postIds,
  signal,
}: {
  postIds: readonly number[]
  signal: AbortSignal
}) {
  if (postIds.length === 0) return []

  const params = new URLSearchParams()
  for (const id of postIds) params.append('postId', String(id))
  const { data } = await client.get<unknown>('/comments', { params, signal })
  return parseCommentsResponse(data)
}

/** Checks the passed error for an Axios 404 response so callers can handle missing posts. */
export function isNotFound(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404
}
