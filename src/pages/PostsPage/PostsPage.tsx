import { FavoritesPreview } from '../../components/FavoritesPreview/FavoritesPreview'
import { FeedControls } from '../../components/FeedControls/FeedControls'
import { MorePostsLoader } from '../../components/MorePostsLoader/MorePostsLoader'
import { PostResults } from '../../components/PostResults/PostResults'
import { usePostsFeed } from '../../hooks/usePostsFeed'
import { useStickyControls } from '../../hooks/useStickyControls'

import styles from './PostsPage.module.scss'

/**
 * Puts together the feed controls, favorites preview, and post results. Passes the feed
 * hook’s results and request state to the cards and pagination controls.
 */
export function PostsPage() {
  const feed = usePostsFeed()
  const { search, favoritesOnly, userId } = feed.filters
  const sticky = useStickyControls(
    search,
    favoritesOnly,
    userId,
    feed.results.loading,
  )

  return (
    <>
      <div className={styles.heading} ref={sticky.headingRef}>
        <h1>Posts</h1>
      </div>
      <div
        className={styles.marker}
        ref={sticky.controlsMarkerRef}
        aria-hidden="true"
      />
      {feed.showFeedControls && <FeedControls {...getFeedControlsProps()} />}
      {feed.showFavoritesPreview && (
        <FavoritesPreview {...getFavoritesPreviewProps()} />
      )}
      <PostResults {...getPostResultsProps()} />
      {feed.pagination.hasMorePosts && (
        <MorePostsLoader {...getMorePostsLoaderProps()} />
      )}
    </>
  )

  function getFeedControlsProps() {
    return {
      controlsRef: sticky.controlsRef,
      showCompactTitle: sticky.showCompactTitle,
      pinned: sticky.controlsPinned,
      userOptions: feed.userOptions,
      userId: feed.selectedUserId,
      onChangeUser: feed.filters.setUserId,
      search,
      favoritesOnly,
      onSearch: feed.filters.setSearch,
      onChangeFilter: feed.filters.setFavoritesOnly,
    }
  }

  function getFavoritesPreviewProps() {
    return {
      posts: feed.favoritePosts,
      authorNames: feed.authorNames,
      commentsFailed: feed.comments.hasFailed,
      getCommentCount: feed.comments.getCount,
      showAll: showAllFavorites,
    }
  }

  function getPostResultsProps() {
    return {
      resultsRef: sticky.resultsRef,
      authorNames: feed.authorNames,
      onReset:
        search !== '' || favoritesOnly || userId !== null
          ? feed.filters.resetFilters
          : undefined,
      filters: {
        userName:
          feed.selectedUserId === null
            ? undefined
            : feed.authorNames.get(feed.selectedUserId),
        favoritesOnly,
        normalizedSearchValue: feed.normalizedSearchValue,
      },
      posts: feed.results,
      comments: feed.comments,
    }
  }

  function getMorePostsLoaderProps() {
    const { canLoadNextPage, failed, loading, loadNextPage } = feed.pagination
    return { canLoadNextPage, failed, loading, loadNextPage }
  }

  function showAllFavorites() {
    feed.filters.setFavoritesOnly(true)
  }
}
