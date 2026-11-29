import classNames from 'classnames'
import { Heart } from 'lucide-react'

import type { Post } from '../../api/posts'
import { useFavorites } from '../../store/favorites'

import styles from './FavoriteButton.module.scss'

interface FavoriteButtonProps {
  post: Post
}

/** Toggles a post in the favorites store and reflects its saved state. */
export function FavoriteButton({ post }: FavoriteButtonProps) {
  const { id: postId, title } = post
  const saved = useFavorites((state) =>
    state.favorites.some(({ id }) => id === postId),
  )
  const toggle = useFavorites((state) => state.toggleFavorite)

  return (
    <button
      type="button"
      className={classNames(styles.button, { [styles.selected]: saved })}
      aria-label={`Favorite: ${title}`}
      aria-pressed={saved}
      title={saved ? 'Remove from favorites' : 'Add to favorites'}
      onClick={toggleFavorite}
    >
      <Heart size={19} aria-hidden fill={saved ? 'currentColor' : 'none'} />
    </button>
  )

  function toggleFavorite() {
    toggle(post)
  }
}
