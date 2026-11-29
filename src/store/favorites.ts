import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Post } from '../api/posts'

export interface SavedCommentCount {
  count: number
  updatedAt: number
}

export interface Favorite {
  id: number
  post?: Post
  commentCount?: SavedCommentCount
}

interface FavoritesState {
  favorites: Favorite[]
  toggleFavorite: (post: Post) => void
  saveCommentCounts: (counts: ReadonlyMap<number, SavedCommentCount>) => void
  restoreFavoritePostDetails: (posts: Post[]) => void
}

/** Saves favorite posts locally so they can be shown before the feed loads. */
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
      restoreFavoritePostDetails: (posts) => {
        const { favorites } = get()
        const missing = favorites.filter(({ post }) => !post)
        if (missing.length === 0) return

        const postsById = new Map(posts.map((post) => [post.id, post]))
        if (!missing.some(({ id }) => postsById.has(id))) return

        set({
          favorites: favorites.map((favorite) => {
            const post = favorite.post ?? postsById.get(favorite.id)
            return post ? { ...favorite, post } : favorite
          }),
        })
      },
    }),
    {
      name: 'posts-app-favorites',
      version: 1,
      partialize: ({ favorites }) => ({ favorites }),
      migrate: (stored) => {
        const { favoriteIds } = (stored ?? {}) as { favoriteIds?: unknown }
        const ids = Array.isArray(favoriteIds) ? favoriteIds : []
        return {
          favorites: ids
            .filter((id): id is number => Number.isSafeInteger(id))
            .map((id) => ({ id })),
        }
      },
    },
  ),
)
