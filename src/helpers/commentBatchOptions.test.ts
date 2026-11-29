import { QueryClient } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'

import { fetchComments } from '../api/posts'
import { firstComment } from '../test/mockData'
import { commentBatchOptions } from './commentBatchOptions'

vi.mock('../api/posts')

it('uses the same cache key for equivalent sets of post IDs', () => {
  expect(commentBatchOptions([10, 1, 2, 1]).queryKey).toEqual(
    commentBatchOptions([1, 2, 10]).queryKey,
  )
})

it('passes the normalized post IDs and abort signal to fetchComments', async () => {
  const client = new QueryClient()
  const { signal } = new AbortController()
  const { queryKey, queryFn } = commentBatchOptions([10, 2, 1, 2])
  if (!queryFn) throw new Error('Expected a batch query function')
  vi.mocked(fetchComments).mockResolvedValueOnce([firstComment])

  await expect(
    queryFn({ client, queryKey, signal, meta: undefined }),
  ).resolves.toEqual([firstComment])
  expect(fetchComments).toHaveBeenCalledExactlyOnceWith({
    postIds: [1, 2, 10],
    signal,
  })
})
