import { MessageCircle } from 'lucide-react'

import { CommentCountSkeleton } from '../LoadingSkeletons/CommentCountSkeleton'

import styles from './CommentCount.module.scss'

interface CommentCountProps {
  commentCount?: number
  commentsFailed?: boolean
}

/**
 * Shows the passed comment count, including zero. Uses a skeleton while the count is
 * pending and hides it when loading fails.
 */
export function CommentCount(props: CommentCountProps) {
  const { commentCount, commentsFailed } = props
  return (
    <>
      {!commentsFailed && (
        <span className={styles.count}>
          {commentCount === undefined ? (
            <CommentCountSkeleton />
          ) : (
            <>
              <MessageCircle size={16} aria-hidden />
              {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
            </>
          )}
        </span>
      )}
    </>
  )
}
