import { describe, expect, it, vi } from 'vitest'

import { firstComment, firstPost, mockUsers } from '../test/mockData'
import {
  fetchComments,
  fetchIndividualPost,
  fetchPosts,
  fetchPostsByPage,
  fetchUsers,
  isNotFound,
} from './posts'

const { mockCreate, mockGet } = vi.hoisted(() => {
  const mockGet = vi.fn<(...args: unknown[]) => Promise<unknown>>()
  const mockCreate = vi.fn(() => ({ get: mockGet }))
  return { mockCreate, mockGet }
})

vi.mock('axios', async () => {
  const axios = (await vi.importActual<typeof import('axios')>('axios')).default
  return {
    __esModule: true,
    default: {
      ...axios,
      create: mockCreate,
    },
  }
})

describe('posts API', () => {
  it('should target JSONPlaceholder', () => {
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        baseURL: 'https://jsonplaceholder.typicode.com',
      }),
    )
  })

  it('should return the post list response body', async () => {
    mockGet.mockResolvedValueOnce({ data: [firstPost] })
    await expect(fetchPosts()).resolves.toEqual([firstPost])
    expect(mockGet).toHaveBeenLastCalledWith('/posts')
  })

  it('should send pagination, search, and user parameters with the request', async () => {
    const { signal } = new AbortController()
    mockGet.mockResolvedValueOnce({
      data: [firstPost],
      headers: { 'x-total-count': '2' },
    })

    await expect(
      fetchPostsByPage({
        page: 1,
        limit: 1,
        search: 'apple',
        userId: 1,
        signal,
      }),
    ).resolves.toEqual({ posts: [firstPost], nextPage: 2 })
    expect(mockGet).toHaveBeenLastCalledWith('/posts', {
      params: { _page: 1, _limit: 1, q: 'apple', userId: 1 },
      signal,
    })
  })

  it('should stop pagination on a short page or when the total is reached', async () => {
    const { signal } = new AbortController()
    const options = { page: 1, limit: 1, search: '', userId: null, signal }
    mockGet
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({
        data: [firstPost],
        headers: { 'x-total-count': '1' },
      })
      .mockResolvedValueOnce({ data: [firstPost] })

    await expect(fetchPostsByPage(options)).resolves.toEqual({
      posts: [],
      nextPage: undefined,
    })
    await expect(fetchPostsByPage(options)).resolves.toEqual({
      posts: [firstPost],
      nextPage: undefined,
    })
    await expect(fetchPostsByPage(options)).resolves.toEqual({
      posts: [firstPost],
      nextPage: 2,
    })
  })

  it('should fetch user names and sort by ID', async () => {
    const { signal } = new AbortController()
    mockGet.mockResolvedValueOnce({ data: [...mockUsers].reverse() })
    await expect(fetchUsers({ signal })).resolves.toEqual(mockUsers)
    expect(mockGet).toHaveBeenLastCalledWith('/users', { signal })
  })

  it('should request a single post with a cancellation signal', async () => {
    const { signal } = new AbortController()
    mockGet.mockResolvedValueOnce({ data: firstPost })
    await expect(fetchIndividualPost(1, signal)).resolves.toEqual(firstPost)
    expect(mockGet).toHaveBeenLastCalledWith('/posts/1', { signal })
  })

  it('should request comments only for the supplied post IDs', async () => {
    mockGet.mockResolvedValueOnce({ data: [firstComment] })
    const { signal } = new AbortController()
    expect(await fetchComments({ postIds: [], signal })).toEqual([])
    expect(mockGet).not.toHaveBeenCalledWith('/comments', expect.anything())

    await expect(
      fetchComments({ postIds: [1, 2, 10], signal }),
    ).resolves.toEqual([firstComment])
    expect(mockGet).toHaveBeenLastCalledWith('/comments', {
      params: new URLSearchParams('postId=1&postId=2&postId=10'),
      signal,
    })
  })

  it('should recognize Axios 404 errors only', () => {
    expect(isNotFound({ isAxiosError: true, response: { status: 404 } })).toBe(
      true,
    )
    expect(isNotFound({ isAxiosError: true, response: { status: 500 } })).toBe(
      false,
    )
    expect(isNotFound(new Error('offline'))).toBe(false)
  })
})
