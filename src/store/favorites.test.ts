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
})
