import type { Ref } from 'react'

import type { Post } from '../../api/posts'
import { PostListSkeleton } from '../LoadingSkeletons/PostListSkeleton'
import { PostCard } from '../PostCard/PostCard'
import { RetryNotice } from '../RetryNotice/RetryNotice'

import sharedStyles from '../../styles/shared.module.scss'
import styles from './PostResults.module.scss'

interface RetryAction {
  run: () => void
  pending: boolean
}

interface PostResultsProps {
  resultsRef: Ref<HTMLElement>
  authorNames?: ReadonlyMap<number, string>
  onReset?: () => void
  filters: {
    userName?: string
    favoritesOnly: boolean
    normalizedSearchValue: string
  }
  posts: {
    visible?: Post[]
    loading: boolean
    retry?: RetryAction
  }
  comments: {
    getCount: (postId: number) => number | undefined
    retry?: RetryAction
    hasFailed?: (postId: number) => boolean
  }
}

interface PostResultsListProps {
  posts: Post[]
  authorNames?: ReadonlyMap<number, string>
  getCommentCount: PostResultsProps['comments']['getCount']
  commentsFailed: (postId: number) => boolean
  normalizedSearchValue: string
  favoritesOnly: boolean
}

/**
 * Shows the post cards. Shows placeholders while posts load,
 * a message when there are no results, and a retry button if a request fails.
 */
export function PostResults(props: PostResultsProps) {
  const { filters, posts, comments, resultsRef, authorNames, onReset } = props
  const { favoritesOnly, normalizedSearchValue, userName } = filters
  const {
    visible: visiblePosts,
    loading: loadingPosts,
    retry: retryPosts,
  } = posts
  const { getCount: getCommentCount, retry: retryComments } = comments
  const commentsFailed = comments.hasFailed ?? (() => Boolean(retryComments))

  return (
    <section ref={resultsRef} aria-labelledby="feed-heading">
      <div className={sharedStyles.sectionHeading}>
        <h2 id="feed-heading">{getFeedHeading(favoritesOnly, userName)}</h2>
        {visiblePosts && onReset && (
          <button
            className={sharedStyles.textButton}
            type="button"
            onClick={onReset}
          >
            Reset filters
          </button>
        )}
      </div>
      {retryComments && visiblePosts && (
        <RetryNotice
          message="We couldn’t load comments."
          retry={retryComments.run}
          retrying={retryComments.pending}
        />
      )}
      {loadingPosts && <PostListSkeleton />}
      {retryPosts && (
        <RetryNotice
          message="We couldn’t load the posts."
          retry={retryPosts.run}
          retrying={retryPosts.pending}
        />
      )}
      {visiblePosts && (
        <PostResultsList
          posts={visiblePosts}
          authorNames={authorNames}
          getCommentCount={getCommentCount}
          commentsFailed={commentsFailed}
          normalizedSearchValue={normalizedSearchValue}
          favoritesOnly={favoritesOnly}
        />
      )}
    </section>
  )
}

function getFeedHeading(favoritesOnly: boolean, userName?: string) {
  let heading: string

  if (favoritesOnly) {
    heading = 'Favorite posts'
  } else if (!userName) {
    heading = 'All posts'
  } else {
    heading = `Posts by ${userName}`
  }

  return heading
}

function PostResultsList(props: PostResultsListProps) {
  const {
    posts,
    authorNames,
    getCommentCount,
    commentsFailed,
    normalizedSearchValue,
    favoritesOnly,
  } = props
  if (!posts.length) {
    return (
      <p className={sharedStyles.statusPanel}>
        {getEmptyMessage(normalizedSearchValue, favoritesOnly)}
      </p>
    )
  }

  return (
    <ul className={styles.list}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard
            post={post}
            authorName={authorNames?.get(post.userId)}
            commentCount={getCommentCount(post.id)}
            commentsFailed={commentsFailed(post.id)}
          />
        </li>
      ))}
    </ul>
  )
}

function getEmptyMessage(
  normalizedSearchValue: string,
  favoritesOnly: boolean,
) {
  let message: string

  if (normalizedSearchValue) {
    message = 'No posts match your search.'
  } else if (favoritesOnly) {
    message = 'Your favorites will appear here.'
  } else {
    message = 'No posts to display.'
  }

  return message
}
