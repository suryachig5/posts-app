import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { fetchComments } from '../api/posts'
import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'
import { useFavorites } from '../store/favorites'
import { firstComment, firstPost, secondPost } from '../test/mockData'
import { createQueryHarness } from '../test/queryHarness'
import { useFeedComments } from './useFeedComments'

vi.mock('../api/posts')

beforeEach(() => {
  vi.resetAllMocks()
  useFavorites.setState({ favorites: [] })
})

afterEach(() => {
  vi.useRealTimers()
})

it('refreshes off-feed favorites in order of expiration', async () => {
  vi.useFakeTimers()
  const now = Date.now()
  useFavorites.setState({
    favorites: [
      {
        id: secondPost.id,
        post: secondPost,
        commentCount: { count: 4, updatedAt: now - QUERY_STALE_TIME_MS + 2000 },
      },
      {
        id: firstPost.id,
        post: firstPost,
        commentCount: { count: 3, updatedAt: now - QUERY_STALE_TIME_MS + 1000 },
      },
    ],
  })
  vi.mocked(fetchComments).mockResolvedValue([firstComment])
  const { wrapper } = createQueryHarness()
  const { result } = renderHook(
    () =>
      useFeedComments({
        pages: undefined,
        favorites: useFavorites((state) => state.favorites),
        showPostPages: false,
        postsPending: false,
      }),
    { wrapper },
  )

  expect(result.current.getCount(firstPost.id)).toBe(3)
  expect(result.current.getCount(secondPost.id)).toBe(4)
  await act(() => vi.advanceTimersByTimeAsync(999).then(() => undefined))
  expect(fetchComments).not.toHaveBeenCalled()

  await act(() => vi.advanceTimersByTimeAsync(1).then(() => undefined))
  expect(fetchComments).toHaveBeenCalledExactlyOnceWith({
    postIds: [firstPost.id],
    signal: expect.any(AbortSignal),
  })

  await act(() => vi.advanceTimersByTimeAsync(1000).then(() => undefined))
  expect(
    vi.mocked(fetchComments).mock.calls.map(([options]) => options.postIds),
  ).toEqual([[firstPost.id], [secondPost.id]])
})

it('waits for the post page and refreshes overlapping favorites in the page batch', async () => {
  useFavorites.setState({ favorites: [{ id: firstPost.id, post: firstPost }] })
  vi.mocked(fetchComments).mockResolvedValue([firstComment])
  const { wrapper } = createQueryHarness()
  const { rerender } = renderHook(
    ({ postsPending }) =>
      useFeedComments({
        pages: postsPending
          ? undefined
          : [{ posts: [firstPost, secondPost], nextPage: undefined }],
        favorites: useFavorites((state) => state.favorites),
        showPostPages: true,
        postsPending,
      }),
    { wrapper, initialProps: { postsPending: true } },
  )

  expect(fetchComments).not.toHaveBeenCalled()
  rerender({ postsPending: false })

  await waitFor(() =>
    expect(useFavorites.getState().favorites[0].commentCount?.count).toBe(1),
  )
  expect(fetchComments).toHaveBeenCalledExactlyOnceWith({
    postIds: [firstPost.id, secondPost.id],
    signal: expect.any(AbortSignal),
  })
})
