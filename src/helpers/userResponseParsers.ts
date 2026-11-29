/**
 * Reads each user’s name and ID from the passed response and sorts the directory by
 * user ID for the author filter.
 */
export function parseUsersResponse(data: unknown) {
  if (!Array.isArray(data)) throw new Error('Invalid users response')

  return data
    .map(parseUser)
    .sort((firstUser, secondUser) => firstUser.id - secondUser.id)
}

function parseUser(user: unknown) {
  if (
    typeof user !== 'object' ||
    user === null ||
    !('id' in user) ||
    !('name' in user)
  ) {
    throw new Error('Invalid user response')
  }

  const { id, name } = user
  if (typeof id !== 'number' || !Number.isSafeInteger(id)) {
    throw new Error('Invalid user ID')
  }
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Invalid user name')
  }

  return { id, name }
}
