import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Post } from '../api/posts'

export interface SavedCommentCount {
  count: number
  updatedAt: number
}

export interface Favorite {
  id: number
  post: Post
  commentCount?: SavedCommentCount
}

interface FavoritesState {
  favorites: Favorite[]
  toggleFavorite: (post: Post) => void
  saveCommentCounts: (counts: ReadonlyMap<number, SavedCommentCount>) => void
}

/** Keeps saved posts and their last known comment counts in local storage. */
export const useFavorites = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      toggleFavorite: (post) =>
        set(({ favorites }) => ({
          favorites: favorites.some(({ id }) => id === post.id)
            ? favorites.filter(({ id }) => id !== post.id)
            : [{ id: post.id, post }, ...favorites],
        })),
      saveCommentCounts: (counts) => {
        const { favorites } = get()
        let changed = false
        const updated = favorites.map((favorite) => {
          const commentCount = counts.get(favorite.id)
          if (
            !commentCount ||
            commentCount.updatedAt <= (favorite.commentCount?.updatedAt ?? 0)
          ) {
            return favorite
          }
          changed = true
          return { ...favorite, commentCount }
        })
        if (changed) set({ favorites: updated })
      },
    }),
    {
      name: 'posts-app-favorites',
      version: 1,
      partialize: ({ favorites }) => ({ favorites }),
    },
  ),
)
