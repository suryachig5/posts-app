import { beforeEach, describe, expect, it } from 'vitest'

import { firstPost, secondPost } from '../test/mockData'
import { useFavorites } from './favorites'

beforeEach(() => {
  useFavorites.setState({ favorites: [] })
})

describe('favorites store', () => {
  it('should save post snapshots in newest-first order and remove a post when toggled again', async () => {
    const { toggleFavorite } = useFavorites.getState()
    toggleFavorite(firstPost)
    toggleFavorite(secondPost)
    const stored = localStorage.getItem('posts-app-favorites')!
    useFavorites.setState({ favorites: [] })
    localStorage.setItem('posts-app-favorites', stored)

    await useFavorites.persist.rehydrate()
    expect(useFavorites.getState().favorites).toEqual([
      { id: secondPost.id, post: secondPost },
      { id: firstPost.id, post: firstPost },
    ])

    toggleFavorite(firstPost)
    expect(useFavorites.getState().favorites).toEqual([
      { id: secondPost.id, post: secondPost },
    ])
  })

  it('should migrate saved IDs and fill in their snapshots as posts load', async () => {
    localStorage.setItem(
      'posts-app-favorites',
      JSON.stringify({ state: { favoriteIds: [firstPost.id, 7] }, version: 0 }),
    )
    await useFavorites.persist.rehydrate()
    expect(useFavorites.getState().favorites).toEqual([
      { id: firstPost.id },
      { id: 7 },
    ])

    useFavorites.getState().restoreFavoritePostDetails([secondPost])
    useFavorites.getState().restoreFavoritePostDetails([firstPost])
    expect(useFavorites.getState().favorites).toEqual([
      { id: firstPost.id, post: firstPost },
      { id: 7 },
    ])
  })
})
