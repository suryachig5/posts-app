import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { MorePostsLoader } from './MorePostsLoader'

it('should announce that another page is loading', () => {
  render(
    <MorePostsLoader
      canLoadNextPage={false}
      failed={false}
      loading
      loadNextPage={vi.fn()}
    />,
  )

  expect(screen.getByRole('status').textContent).toBe('Loading more posts…')
})
