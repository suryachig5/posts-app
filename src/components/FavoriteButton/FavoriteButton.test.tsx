import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'

import { useFavorites } from '../../store/favorites'
import { firstPost } from '../../test/mockData'
import { FavoriteButton } from './FavoriteButton'

beforeEach(() => {
  useFavorites.setState({ favorites: [] })
})

it('should toggle the favorite button and its accessible pressed state', async () => {
  const user = userEvent.setup()
  render(<FavoriteButton post={firstPost} />)
  const button = screen.getByRole('button', {
    name: 'Favorite: First post',
    pressed: false,
  })
  await user.click(button)
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(useFavorites.getState().favorites).toEqual([
    { id: firstPost.id, post: firstPost },
  ])
  await user.click(button)
  expect(button.getAttribute('aria-pressed')).toBe('false')
})
