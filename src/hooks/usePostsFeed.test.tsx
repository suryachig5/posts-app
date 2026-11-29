import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import {
  fetchComments,
  fetchPosts,
  fetchPostsByPage,
  fetchUsers,
} from '../api/posts'
import { useFavorites } from '../store/favorites'
import { useFeedFilter } from '../store/feedFilter'
import {
  firstComment,
  firstPost,
  mockUsers,
  secondPost,
} from '../test/mockData'
import { createQueryHarness } from '../test/queryHarness'
import { usePostsFeed } from './usePostsFeed'

vi.mock('../api/posts')

beforeEach(() => {
  vi.resetAllMocks()
  useFavorites.setState({ favorites: [] })
  useFeedFilter.getState().resetFilters()
  vi.mocked(fetchComments).mockResolvedValue([firstComment])
  vi.mocked(fetchUsers).mockResolvedValue(mockUsers)
})

it('should prepare visible posts, authors, comment counts, and pagination', async () => {
  const { wrapper } = createQueryHarness()
  vi.mocked(fetchPostsByPage).mockResolvedValueOnce({
    posts: [firstPost],
    nextPage: 2,
  })
  const { result } = renderHook(usePostsFeed, { wrapper })

  await waitFor(() => {
    const feed = result.current
    expect(feed.results.visible).toEqual([firstPost])
    expect(feed.authorNames.get(firstPost.userId)).toBe(mockUsers[0].name)
    expect(feed.comments.getCount(firstPost.id)).toBe(1)
    expect(feed.pagination.hasMorePosts).toBe(true)
  })
  expect(fetchPosts).not.toHaveBeenCalled()
})

it('should restore post details for older favorites saved by ID', async () => {
  const { wrapper } = createQueryHarness()
  useFavorites.setState({ favorites: [{ id: secondPost.id }] })
  useFeedFilter.setState({ favoritesOnly: true })
  vi.mocked(fetchPosts).mockResolvedValueOnce([firstPost, secondPost])

  const { result } = renderHook(usePostsFeed, { wrapper })

  await waitFor(() =>
    expect(result.current.results.visible).toEqual([secondPost]),
  )
  expect(useFavorites.getState().favorites).toEqual([
    { id: secondPost.id, post: secondPost },
  ])
  expect(fetchPostsByPage).not.toHaveBeenCalled()
})
