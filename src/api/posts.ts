import axios from 'axios'

import { API_BASE_URL } from '../constants/apiBaseUrl'
import { API_TIMEOUT_MS } from '../constants/queryTimes'
import {
  parseCommentsResponse,
  parseIndividualPostResponse,
  parsePostsResponse,
} from '../helpers/postResponseParsers'
import { parseUsersResponse } from '../helpers/userResponseParsers'

/** A post returned by the posts API. */
export interface Post {
  id: number
  userId: number
  title: string
  body: string
}

/** A comment returned by the comments API, linked to a post by its ID. */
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

/** Fetches the full list of posts for the feed. */
export async function fetchPosts() {
  const { data } = await client.get<unknown>('/posts')
  return parsePostsResponse(data)
}

/** Fetches one page of posts with optional server-side search and user filtering. */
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

/** Fetches names and IDs for the feed filter, including users outside the current page. */
export async function fetchUsers({ signal }: { signal: AbortSignal }) {
  const { data } = await client.get<unknown>('/users', { signal })
  return parseUsersResponse(data)
}

/** Fetches a single post by ID and supports request cancellation. */
export async function fetchIndividualPost(postId: number, signal: AbortSignal) {
  const { data } = await client.get<unknown>(`/posts/${postId}`, { signal })
  return parseIndividualPostResponse(data, postId)
}

/** Fetches comments for the requested posts using repeated postId parameters. */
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

/** Checks whether an API request failed with HTTP 404. */
export function isNotFound(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404
}
