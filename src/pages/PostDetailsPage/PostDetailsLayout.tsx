import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { PropsWithChildren } from 'react'

import sharedStyles from '../../styles/shared.module.scss'
import styles from './PostDetailsLayout.module.scss'

/**
 * Wraps the passed content in the detail page layout so the back link is available
 * during loading and error states.
 */
export function PostDetailsLayout({ children }: PropsWithChildren) {
  return (
    <div className={styles.page}>
      <Link className={sharedStyles.backLink} to="/">
        <ArrowLeft size={18} aria-hidden /> Back to posts
      </Link>
      {children}
    </div>
  )
}
