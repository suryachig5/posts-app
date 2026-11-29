import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchComments, fetchIndividualPost } from '../api/posts'
import { postKeys } from '../api/queryKeys'
import { commentBatchOptions } from '../helpers/commentBatchOptions'
import { firstComment, firstPost, secondComment } from '../test/mockData'
import { createQueryHarness } from '../test/queryHarness'
import { usePostDetails } from './usePostDetails'

const batchOptions = commentBatchOptions([1, 2])

vi.mock('../api/posts')

const fetchPostMock = vi.mocked(fetchIndividualPost)
const fetchCommentsMock = vi.mocked(fetchComments)

beforeEach(() => {
  fetchPostMock.mockResolvedValue(firstPost)
  fetchCommentsMock.mockResolvedValue([firstComment])
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('usePostDetails', () => {
  it('should use the cached post page and comment batch without making another request', () => {
    const { client, wrapper } = createQueryHarness()
    client.setQueryData(postKeys.paged('', null), {
      pages: [{ posts: [firstPost] }],
      pageParams: [1],
    })
    client.setQueryData(batchOptions.queryKey, [firstComment, secondComment])
    const { result } = renderHook(() => usePostDetails(1), { wrapper })

    expect(result.current.post.data).toEqual(firstPost)
    expect(result.current.comments.data).toEqual([firstComment])
    expect(fetchPostMock).not.toHaveBeenCalled()
    expect(fetchCommentsMock).not.toHaveBeenCalled()
  })

  it('should reuse a stale post from a cached feed page without a request on mount', () => {
    const { client, wrapper } = createQueryHarness()
    client.setDefaultOptions({ queries: { staleTime: 0, retry: false } })
    const updatedAt = Date.now() - 1000
    client.setQueryData(
      postKeys.paged('apple', null),
      {
        pages: [{ posts: [firstPost] }],
        pageParams: [1],
      },
      { updatedAt },
    )

    const { result } = renderHook(() => usePostDetails(firstPost.id), {
      wrapper,
    })

    expect(result.current.post.data).toEqual(firstPost)
    expect(result.current.post.dataUpdatedAt).toBe(updatedAt)
    expect(result.current.post.isStale).toBe(true)
    expect(result.current.post.isFetching).toBe(false)
    expect(fetchPostMock).not.toHaveBeenCalled()
  })

  it('should start detail requests when the feed cache is empty', async () => {
    const { wrapper } = createQueryHarness()
    const { result } = renderHook(() => usePostDetails(1), { wrapper })
    await waitFor(() =>
      expect(result.current.comments.data).toEqual([firstComment]),
    )
    expect(result.current.post.data).toEqual(firstPost)
    expect(fetchPostMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
    expect(fetchCommentsMock).toHaveBeenCalledWith({
      postIds: [1],
      signal: expect.any(AbortSignal),
    })
  })

  it('should wait for a comment batch already in flight', async () => {
    const { client, wrapper } = createQueryHarness()
    fetchCommentsMock.mockResolvedValue([firstComment, secondComment])
    const comments = client.query(batchOptions)
    const { result } = renderHook(() => usePostDetails(1), { wrapper })
    await comments
    await waitFor(() =>
      expect(result.current.comments.data).toEqual([firstComment]),
    )
    expect(result.current.post.data).toEqual(firstPost)
    expect(fetchCommentsMock).toHaveBeenCalledTimes(1)
  })

  it('should fall back to a thread request if the pending comment batch fails', async () => {
    const { client, wrapper } = createQueryHarness()
    fetchCommentsMock.mockRejectedValueOnce(
      new Error('Feed comments unavailable'),
    )
    const feedRequests = Promise.allSettled([client.query(batchOptions)])
    const { result } = renderHook(() => usePostDetails(1), { wrapper })
    await feedRequests
    await waitFor(() =>
      expect(result.current.comments.data).toEqual([firstComment]),
    )
    expect(result.current.post.data).toEqual(firstPost)
    expect(fetchPostMock).toHaveBeenCalledTimes(1)
    expect(fetchCommentsMock).toHaveBeenCalledTimes(2)
  })
})
