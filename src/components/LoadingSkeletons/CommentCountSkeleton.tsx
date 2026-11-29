import classNames from 'classnames'

import styles from './LoadingSkeletons.module.scss'

/** Keeps space for the comment icon and count until the count is available. */
export function CommentCountSkeleton() {
  return (
    <span className={styles.countLoading} aria-label="Loading comment count">
      <span
        className={classNames(styles.shimmer, styles.icon)}
        aria-hidden="true"
      />
      <span
        className={classNames(styles.shimmer, styles.count)}
        aria-hidden="true"
      />
    </span>
  )
}
