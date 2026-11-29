import classNames from 'classnames'
import { ArrowRight, Heart } from 'lucide-react'

import { FAVORITES_PREVIEW_LIMIT } from '../../constants/feedLimits'
import { CompactPostCard } from '../CompactPostCard/CompactPostCard'

import type { Post } from '../../api/posts'

import sharedStyles from '../../styles/shared.module.scss'
import styles from './FavoritesPreview.module.scss'

interface FavoritesPreviewProps {
  posts: Post[]
  authorNames?: ReadonlyMap<number, string>
  commentsFailed: boolean | ((postId: number) => boolean)
  getCommentCount: (postId: number) => number | undefined
  showAll: () => void
}

/**
 * Shows the most recently saved posts up to the preview limit. The View all favorites
 * button switches the feed to Favorites when more posts are saved.
 */
export function FavoritesPreview(props: FavoritesPreviewProps) {
  const {
    posts: favoritePosts,
    authorNames,
    commentsFailed,
    getCommentCount,
    showAll,
  } = props
  const canViewAll = favoritePosts.length > FAVORITES_PREVIEW_LIMIT

  return (
    <section className={styles.favorites} aria-labelledby="favorites-heading">
      <div className={classNames(sharedStyles.sectionHeading, styles.heading)}>
        <h2 id="favorites-heading">
          <Heart size={18} aria-hidden /> Favorites ({favoritePosts.length})
        </h2>
        {canViewAll && (
          <button
            className={sharedStyles.textButton}
            type="button"
            onClick={showAll}
          >
            View all favorites <ArrowRight size={16} aria-hidden />
          </button>
        )}
      </div>
      <div className={styles.cards}>
        {favoritePosts.slice(0, FAVORITES_PREVIEW_LIMIT).map((post) => (
          <CompactPostCard
            key={post.id}
            post={post}
            authorName={authorNames?.get(post.userId)}
            commentCount={getCommentCount(post.id)}
            commentsFailed={
              typeof commentsFailed === 'function'
                ? commentsFailed(post.id)
                : commentsFailed
            }
          />
        ))}
      </div>
    </section>
  )
}
