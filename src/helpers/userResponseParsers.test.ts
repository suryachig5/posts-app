import { expect, it } from 'vitest'

import { parseUsersResponse } from './userResponseParsers'

it.each([
  null,
  [null],
  [{}],
  [{ id: '1', name: 'Leanne' }],
  [{ id: 1.5, name: 'Leanne' }],
  [{ id: 1, name: ' ' }],
])('should reject malformed users data: %j', (data) => {
  expect(() => parseUsersResponse(data)).toThrow(/Invalid user/)
})
