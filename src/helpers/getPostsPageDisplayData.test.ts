import { expect, it } from 'vitest'

import { firstPost, secondPost } from '../test/mockData'
import { getPostsPageDisplayData } from './getPostsPageDisplayData'

const otherUserPost = { ...secondPost, userId: 2 }
const posts = [firstPost, otherUserPost]

it('should preserve saved order', () => {
  const feed = getPostsPageDisplayData({
    entries: posts,
    favorites: [
      { id: 2, post: otherUserPost },
      { id: 1, post: firstPost },
    ],
    search: '',
    favoritesOnly: false,
    userId: null,
  })

  expect(feed.favoritePosts).toEqual([otherUserPost, firstPost])
  expect(feed.visiblePosts).toEqual(posts)
  expect(feed.showPreview).toBe(true)
})

it('should show favorites from every user while filtering All posts by user', () => {
  const feed = getPostsPageDisplayData({
    entries: posts,
    favorites: [
      { id: 2, post: otherUserPost },
      { id: 1, post: firstPost },
    ],
    search: '',
    favoritesOnly: false,
    userId: 1,
  })

  expect(feed.showPreview).toBe(true)
  expect(feed.favoritePosts).toEqual([otherUserPost, firstPost])
  expect(feed.visiblePosts).toEqual([firstPost])
})

it('should search saved posts by the selected user', () => {
  const feed = getPostsPageDisplayData({
    entries: posts,
    favorites: [
      { id: 1, post: firstPost },
      { id: 2, post: otherUserPost },
    ],
    search: ' ORANGE ',
    favoritesOnly: true,
    userId: 2,
  })

  expect(feed.visiblePosts).toEqual([otherUserPost])
  expect(feed.selectedUserId).toBe(2)
  expect(feed.showPreview).toBe(false)
})

it('should use all available favorites when the selected user has none', () => {
  const feed = getPostsPageDisplayData({
    entries: posts,
    favorites: [{ id: 1, post: firstPost }],
    search: '',
    favoritesOnly: true,
    userId: 2,
  })

  expect(feed.userIds).toEqual([1])
  expect(feed.selectedUserId).toBeNull()
  expect(feed.visiblePosts).toEqual([firstPost])
})

it('should show a saved snapshot when the post is missing from the feed', () => {
  const feed = getPostsPageDisplayData({
    entries: [firstPost],
    favorites: [{ id: otherUserPost.id, post: otherUserPost }],
    search: 'orange',
    favoritesOnly: true,
    userId: 2,
  })

  expect(feed.visiblePosts).toEqual([otherUserPost])
})
