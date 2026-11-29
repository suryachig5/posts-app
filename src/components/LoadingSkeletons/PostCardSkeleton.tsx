import classNames from 'classnames'

import styles from './LoadingSkeletons.module.scss'

/** Keeps the shape of a feed card while the post data loads. */
export function PostCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={classNames(styles.shimmer, styles.title)} />
      <div className={classNames(styles.shimmer, styles.line)} />
      <div className={classNames(styles.shimmer, styles.line, styles.short)} />
      <div className={classNames(styles.shimmer, styles.count)} />
    </div>
  )
}
