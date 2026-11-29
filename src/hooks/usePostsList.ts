import { useInfiniteQuery } from '@tanstack/react-query'

import { fetchPostsByPage } from '../api/posts'
import { postKeys } from '../api/queryKeys'
import { POSTS_PAGE_SIZE } from '../constants/feedLimits'

interface PostsListOptions {
  search: string
  userId: number | null
  favoritesOnly: boolean
}

/** Loads post pages for the passed search and author filter. Pauses in Favorites mode. */
export function usePostsList({
  search,
  userId,
  favoritesOnly,
}: PostsListOptions) {
  return useInfiniteQuery({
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
}
