import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { CommentCount } from '../CommentCount/CommentCount'
import { FavoriteButton } from '../FavoriteButton/FavoriteButton'

import type { Post } from '../../api/posts'

import sharedStyles from '../../styles/shared.module.scss'
import styles from './PostCard.module.scss'

/** The post, author label, and comment state passed to either card layout. */
export interface PostCardProps {
  post: Post
  authorName?: string
  commentCount?: number
  commentsFailed?: boolean
}

/**
 * Shows the post title, author, body, and comment count in the feed. The title opens
 * the detail page and the heart toggles the favorite.
 */
export function PostCard(props: PostCardProps) {
  const { post, authorName, commentCount, commentsFailed } = props
  const { id, title, body } = post

  return (
    <article className={styles.card}>
      <div className={styles.heading}>
        <h3>
          <Link className={styles.link} to={`/posts/${id}`}>
            {title}
          </Link>
        </h3>
        <FavoriteButton post={post} />
      </div>
      {authorName && <p className={sharedStyles.postUser}>{authorName}</p>}
      <p className={styles.body}>{body}</p>
      <div className={styles.footer}>
        <CommentCount
          commentCount={commentCount}
          commentsFailed={commentsFailed}
        />
        <ArrowUpRight size={18} aria-hidden />
      </div>
    </article>
  )
}
