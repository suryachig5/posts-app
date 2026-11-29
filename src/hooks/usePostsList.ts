import { queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import { fetchPosts, fetchPostsByPage } from '../api/posts'
import { postKeys } from '../api/queryKeys'

/** Defines the shared query key and fetcher for the full post list. */
export const postsListOptions = queryOptions({
  queryKey: postKeys.list(),
  queryFn: fetchPosts,
})

interface PostsListOptions {
  search: string
  userId: number | null
  favoritesOnly: boolean
  hasFavoritesWithoutPostDetails: boolean
}

export const POSTS_PAGE_SIZE = 15

/** Loads post pages and looks up older favorites saved as IDs. */
export function usePostsList(options: PostsListOptions) {
  const { search, userId, favoritesOnly, hasFavoritesWithoutPostDetails } =
    options
  const posts = useInfiniteQuery({
    queryKey: postKeys.paged(search, userId),
    queryFn: ({ pageParam, signal }) =>
      fetchPostsByPage({
        page: pageParam,
        limit: POSTS_PAGE_SIZE,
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
  return { posts, allPostsForFavorites }
}
