import { useCallback, useEffect, useMemo } from 'react'

import { getPostsPageDisplayData } from '../helpers/getPostsPageDisplayData'
import { useFavorites } from '../store/favorites'
import { useFeedFilter } from '../store/feedFilter'
import { useDebouncedSearch } from './useDebouncedSearch'
import { usePostsList } from './usePostsList'
import { useUsers } from './useUsers'

interface RetryableQuery {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

/** Prepares feed data, saved posts, and request state for the posts page. */
export function usePostsFeed() {
  const favorites = useFavorites((state) => state.favorites)
  const restoreFavoritePostDetails = useFavorites(
    (state) => state.restoreFavoritePostDetails,
  )
  const filters = useFeedFilter()
  const { search, favoritesOnly, userId } = filters
  const normalizedSearchValue = search.trim().toLowerCase()
  const debouncedSearchTerm = useDebouncedSearch(normalizedSearchValue)
  const { posts, comments, allPostsForFavorites } = usePostsList({
    search: debouncedSearchTerm,
    userId,
    favoritesOnly,
    hasFavoritesWithoutPostDetails: favorites.some(({ post }) => !post),
  })
  const { data: users } = useUsers()
  const authorNames = useMemo(
    () => new Map(users?.map(({ id, name }) => [id, name])),
    [users],
  )
  const { data: postsForIncompleteFavorites } = allPostsForFavorites

  useEffect(() => {
    if (postsForIncompleteFavorites)
      restoreFavoritePostDetails(postsForIncompleteFavorites)
  }, [postsForIncompleteFavorites, restoreFavoritePostDetails])

  const loadedPosts = useMemo(
    () => posts.data?.pages.flatMap((page) => page.posts),
    [posts.data],
  )
  const display = getPostsPageDisplayData({
    entries: postsForIncompleteFavorites ?? loadedPosts ?? [],
    favorites,
    search,
    favoritesOnly,
    userId,
  })
  const selectedUserId = favoritesOnly ? display.selectedUserId : userId
  const commentsRetry = getRetryAction(comments)
  const searchPending =
    !favoritesOnly && debouncedSearchTerm !== normalizedSearchValue
  const resultsLoading = searchPending || (!favoritesOnly && posts.isPending)
  const { fetchNextPage } = posts
  const loadNextPage = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])
  const hasMorePosts = !favoritesOnly && !searchPending && posts.hasNextPage

  return {
    filters,
    authorNames,
    userOptions: getUserOptions(),
    selectedUserId,
    normalizedSearchValue,
    showFeedControls:
      posts.isFetched || search !== '' || favoritesOnly || userId !== null,
    showFavoritesPreview: display.showPreview,
    favoritePosts: display.favoritePosts,
    results: {
      visible: getVisiblePosts(),
      loading: resultsLoading,
      retry: getPostsRetryAction(),
    },
    comments: { getCount: getCommentCount, retry: commentsRetry },
    pagination: {
      hasMorePosts,
      canLoadNextPage: !posts.isFetching && !posts.isFetchNextPageError,
      failed: posts.isFetchNextPageError,
      loading: posts.isFetchingNextPage,
      loadNextPage,
    },
  }

  function getUserOptions() {
    return (users ?? [])
      .filter(({ id }) => !favoritesOnly || display.userIds.includes(id))
      .map(({ id, name }) => ({ value: String(id), label: name }))
  }

  function getVisiblePosts() {
    if (favoritesOnly) return display.visiblePosts
    if (searchPending) return undefined
    return loadedPosts
  }

  function getPostsRetryAction() {
    if (favoritesOnly || searchPending) return undefined
    return getRetryAction(posts)
  }

  function getCommentCount(postId: number) {
    return comments.data ? (comments.data.get(postId)?.length ?? 0) : undefined
  }
}

function getRetryAction({
  data,
  isError,
  isFetching,
  refetch,
}: RetryableQuery) {
  if (isError && !data) {
    return { run: refetch, pending: isFetching }
  }
}
