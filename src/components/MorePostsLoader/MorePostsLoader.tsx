import { usePostPagination } from '../../hooks/usePostPagination'
import { RetryNotice } from '../RetryNotice/RetryNotice'

import styles from './MorePostsLoader.module.scss'

interface MorePostsLoaderProps {
  canLoadNextPage: boolean
  failed: boolean
  loading: boolean
  loadNextPage: () => void
}

/**
 * Watches the end of the feed and calls the passed loader as the reader scrolls near
 * it. Shows a loading message or a retry button for the next page.
 */
export function MorePostsLoader(props: MorePostsLoaderProps) {
  const { canLoadNextPage, failed, loading, loadNextPage } = props
  const endOfResultsRef = usePostPagination({
    enabled: canLoadNextPage,
    loadNextPage,
  })

  return (
    <div className={styles.endOfResults} ref={endOfResultsRef}>
      {loading && (
        <p className={styles.loadingMessage} role="status">
          Loading more posts…
        </p>
      )}
      {failed && (
        <RetryNotice
          message="We couldn’t load more posts."
          retry={loadNextPage}
          retrying={loading}
        />
      )}
    </div>
  )
}
