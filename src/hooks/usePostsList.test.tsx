import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchComments, fetchPostsByPage } from '../api/posts'
import { firstComment, firstPost, secondPost } from '../test/mockData'
import { createQueryHarness } from '../test/queryHarness'
import { usePostsList } from './usePostsList'

vi.mock('../api/posts')

const fetchPostsMock = vi.mocked(fetchPostsByPage)
const fetchCommentsMock = vi.mocked(fetchComments)

beforeEach(() => {
  fetchPostsMock.mockResolvedValue({
    posts: [firstPost, secondPost],
    nextPage: undefined,
  })
  fetchCommentsMock.mockResolvedValue([firstComment])
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('usePostsList', () => {
  it('should load posts without requesting comments itself', async () => {
    const { wrapper } = createQueryHarness()
    const { result } = renderHook(
      () =>
        usePostsList({
          search: '',
          userId: null,
          favoritesOnly: false,
          hasFavoritesWithoutPostDetails: false,
        }),
      { wrapper },
    )

    await waitFor(() =>
      expect(result.current.posts.data?.pages[0]?.posts).toEqual([
        firstPost,
        secondPost,
      ]),
    )
    expect(fetchCommentsMock).not.toHaveBeenCalled()
  })
})
