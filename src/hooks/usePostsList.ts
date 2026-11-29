import { queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import type { Comment } from '../api/posts'
import { fetchComments, fetchPosts, fetchPostsByPage } from '../api/posts'
import { commentKeys, postKeys } from '../api/queryKeys'

/** Defines the shared query key and fetcher for the full post list. */
export const postsListOptions = queryOptions({
  queryKey: postKeys.list(),
  queryFn: fetchPosts,
})

/** Defines the shared query key and fetcher for the full comment list. */
export const commentsListOptions = queryOptions({
  queryKey: commentKeys.list(),
  queryFn: () => fetchComments(),
})

function groupCommentsByPostId(comments: Comment[]) {
  const commentsByPostId = new Map<number, Comment[]>()

  for (const comment of comments) {
    const { postId } = comment
    const postComments = commentsByPostId.get(postId)

    if (postComments) {
      postComments.push(comment)
    } else {
      commentsByPostId.set(postId, [comment])
    }
  }

  return commentsByPostId
}

interface PostsListOptions {
  search: string
  userId: number | null
  favoritesOnly: boolean
  hasFavoritesWithoutPostDetails: boolean
}

const pageSize = 15

/** Loads post pages and comment counts, and looks up older favorites saved as IDs. */
export function usePostsList(options: PostsListOptions) {
  const { search, userId, favoritesOnly, hasFavoritesWithoutPostDetails } =
    options
  const posts = useInfiniteQuery({
    queryKey: postKeys.paged(search, userId),
    queryFn: ({ pageParam, signal }) =>
      fetchPostsByPage({
        page: pageParam,
        limit: pageSize,
        search,
        userId,
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled: !favoritesOnly,
  })
  const allPostsForFavorites = useQuery({
    ...postsListOptions,
    enabled: hasFavoritesWithoutPostDetails,
  })
  const comments = useQuery({
    ...commentsListOptions,
    select: groupCommentsByPostId,
  })
  return { posts, comments, allPostsForFavorites }
}
