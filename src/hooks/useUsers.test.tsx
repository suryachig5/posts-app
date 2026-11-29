import { renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { fetchUsers } from '../api/posts'
import { mockUsers } from '../test/mockData'
import { createQueryHarness } from '../test/queryHarness'
import { useUsers } from './useUsers'

vi.mock('../api/posts')

it('should share the cached user directory across consumers', async () => {
  const { wrapper } = createQueryHarness()
  vi.mocked(fetchUsers).mockResolvedValueOnce(mockUsers)

  const first = renderHook(useUsers, { wrapper })
  await waitFor(() => expect(first.result.current.data).toEqual(mockUsers))
  first.unmount()

  const second = renderHook(useUsers, { wrapper })
  expect(second.result.current.data).toEqual(mockUsers)
  expect(fetchUsers).toHaveBeenCalledOnce()
})
