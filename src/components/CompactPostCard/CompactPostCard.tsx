import { Link } from 'react-router-dom'

import { CommentCount } from '../CommentCount/CommentCount'
import { FavoriteButton } from '../FavoriteButton/FavoriteButton'

import type { PostCardProps } from '../PostCard/PostCard'

import styles from './CompactPostCard.module.scss'

/**
 * Shows the title and comment count in the Favorites preview, with a link to the post
 * and a heart to remove it.
 */
export function CompactPostCard(props: PostCardProps) {
  const { post, authorName, commentCount, commentsFailed } = props
  const { id, title } = post

  return (
    <article className={styles.card}>
      <div className={styles.heading}>
        <h3>
          <Link className={styles.link} to={`/posts/${id}`}>
            <span className={styles.title}>{title}</span>
          </Link>
        </h3>
        {authorName && <p className={styles.author}>{authorName}</p>}
      </div>
      <div className={styles.footer}>
        <CommentCount
          commentCount={commentCount}
          commentsFailed={commentsFailed}
        />
        <FavoriteButton post={post} />
      </div>
    </article>
  )
}
