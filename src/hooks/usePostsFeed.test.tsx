import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import {
  fetchComments,
  fetchPosts,
  fetchPostsByPage,
  fetchUsers,
} from '../api/posts'
import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'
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
  expect(useFavorites.getState().favorites).toMatchObject([
    { id: secondPost.id, post: secondPost },
  ])
  expect(fetchPostsByPage).not.toHaveBeenCalled()
})

it('requests comments for each loaded page and preserves earlier counts when a batch fails', async () => {
  const { wrapper } = createQueryHarness()
  vi.mocked(fetchPostsByPage)
    .mockResolvedValueOnce({ posts: [firstPost], nextPage: 2 })
    .mockResolvedValueOnce({ posts: [secondPost], nextPage: undefined })
  vi.mocked(fetchComments)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce([firstComment])
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce([])
  const { result } = renderHook(usePostsFeed, { wrapper })

  await waitFor(() => expect(result.current.comments.retry).toBeDefined())
  act(() => result.current.comments.retry?.run())
  await waitFor(() =>
    expect(result.current.comments.getCount(firstPost.id)).toBe(1),
  )
  act(() => result.current.pagination.loadNextPage())
  await waitFor(() =>
    expect(result.current.comments.hasFailed(secondPost.id)).toBe(true),
  )
  expect(result.current.comments.getCount(firstPost.id)).toBe(1)
  expect(
    vi.mocked(fetchComments).mock.calls.map(([options]) => options.postIds),
  ).toEqual([[firstPost.id], [firstPost.id], [secondPost.id]])

  act(() => result.current.comments.retry?.run())
  await waitFor(() =>
    expect(result.current.comments.getCount(secondPost.id)).toBe(0),
  )
})

it('saves the count when a post is favorited and uses it on a new mount', async () => {
  vi.mocked(fetchPostsByPage).mockResolvedValue({
    posts: [firstPost],
    nextPage: undefined,
  })
  const { wrapper } = createQueryHarness()
  const { result, unmount } = renderHook(usePostsFeed, { wrapper })
  await waitFor(() =>
    expect(result.current.comments.getCount(firstPost.id)).toBe(1),
  )
  act(() => useFavorites.getState().toggleFavorite(firstPost))
  const favorite = useFavorites.getState().favorites[0]
  expect(favorite.commentCount?.count).toBe(1)
  expect(
    JSON.parse(localStorage.getItem('posts-app-favorites')!).state.favorites,
  ).toEqual([favorite])
  unmount()

  vi.mocked(fetchComments).mockClear()
  useFeedFilter.setState({ favoritesOnly: true })
  const savedFeed = renderHook(usePostsFeed, createQueryHarness())
  expect(savedFeed.result.current.comments.getCount(firstPost.id)).toBe(1)
  expect(fetchComments).not.toHaveBeenCalled()
})

it('shows a stale saved count while fetching its replacement', async () => {
  useFeedFilter.setState({ favoritesOnly: true })
  useFavorites.setState({
    favorites: [
      {
        id: secondPost.id,
        post: secondPost,
        commentCount: {
          count: 7,
          updatedAt: Date.now() - QUERY_STALE_TIME_MS - 1,
        },
      },
    ],
  })
  vi.mocked(fetchComments).mockResolvedValueOnce([])
  const { result } = renderHook(usePostsFeed, createQueryHarness())
  expect(result.current.comments.getCount(secondPost.id)).toBe(7)
  await waitFor(() =>
    expect(useFavorites.getState().favorites[0].commentCount?.count).toBe(0),
  )
  expect(result.current.comments.getCount(secondPost.id)).toBe(0)
  expect(fetchComments).toHaveBeenCalledExactlyOnceWith({
    postIds: [secondPost.id],
    signal: expect.any(AbortSignal),
  })
})
