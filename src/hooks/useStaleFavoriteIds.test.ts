import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'
import { firstPost, secondPost } from '../test/mockData'
import { useStaleFavoriteIds } from './useStaleFavoriteIds'

afterEach(() => {
  vi.useRealTimers()
})

it('returns off-feed favorites with missing or expired counts', () => {
  vi.useFakeTimers()
  const thirdPost = { ...firstPost, id: 3 }
  const { result } = renderHook(() =>
    useStaleFavoriteIds(
      [
        { id: firstPost.id, post: firstPost },
        {
          id: secondPost.id,
          post: secondPost,
          commentCount: {
            count: 5,
            updatedAt: Date.now() - QUERY_STALE_TIME_MS,
          },
        },
        { id: thirdPost.id, post: thirdPost },
      ],
      new Set([thirdPost.id]),
    ),
  )

  expect(result.current).toEqual([firstPost.id, secondPost.id])
  expect(vi.getTimerCount()).toBe(0)
})

it('rechecks each fresh count at its expiry and clears the timer on unmount', () => {
  vi.useFakeTimers()
  const now = Date.now()
  const { result, unmount } = renderHook(() =>
    useStaleFavoriteIds(
      [
        {
          id: firstPost.id,
          post: firstPost,
          commentCount: {
            count: 5,
            updatedAt: now - QUERY_STALE_TIME_MS + 1000,
          },
        },
        {
          id: secondPost.id,
          post: secondPost,
          commentCount: {
            count: 5,
            updatedAt: now - QUERY_STALE_TIME_MS + 2000,
          },
        },
      ],
      new Set(),
    ),
  )

  act(() => {
    vi.advanceTimersByTime(999)
  })
  expect(result.current).toEqual([])

  act(() => {
    vi.advanceTimersByTime(1)
  })
  expect(result.current).toEqual([firstPost.id])
  expect(vi.getTimerCount()).toBe(1)

  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
