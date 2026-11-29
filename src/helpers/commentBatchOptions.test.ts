import { QueryClient } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'

import { fetchComments } from '../api/posts'
import { commentKeys } from '../api/queryKeys'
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

it('seeds a thread for each requested post, including posts with no comments', async () => {
  const client = new QueryClient()
  vi.mocked(fetchComments).mockResolvedValueOnce([firstComment])

  await client.query(commentBatchOptions([firstComment.postId, 10]))

  expect(client.getQueryData(commentKeys.byPost(firstComment.postId))).toEqual([
    firstComment,
  ])
  expect(client.getQueryData(commentKeys.byPost(10))).toEqual([])
})

it('keeps a thread that was updated while the batch was in flight', async () => {
  const client = new QueryClient()
  const key = commentKeys.byPost(firstComment.postId)
  const newerComment = { ...firstComment, body: 'Updated comment' }
  vi.mocked(fetchComments).mockImplementationOnce(async () => {
    client.setQueryData(key, [newerComment])
    return [firstComment]
  })

  await client.query(commentBatchOptions([firstComment.postId]))

  expect(client.getQueryData(key)).toEqual([newerComment])
})

it('does not seed a thread when the batch is aborted', async () => {
  const client = new QueryClient()
  const controller = new AbortController()
  const { queryKey, queryFn } = commentBatchOptions([firstComment.postId])
  if (!queryFn) throw new Error('Expected a batch query function')
  vi.mocked(fetchComments).mockImplementationOnce(async () => {
    controller.abort()
    return [firstComment]
  })

  await expect(
    queryFn({ client, queryKey, signal: controller.signal, meta: undefined }),
  ).rejects.toMatchObject({ name: 'AbortError' })
  expect(
    client.getQueryData(commentKeys.byPost(firstComment.postId)),
  ).toBeUndefined()
})
