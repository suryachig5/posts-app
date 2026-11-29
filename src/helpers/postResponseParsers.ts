import type { Comment, Post } from '../api/posts'

/** Returns the passed array after validating every post. */
export function parsePostsResponse(data: unknown) {
  if (!Array.isArray(data) || !data.every(isPostValid)) {
    throw new Error('Invalid posts response')
  }
  return data
}

/**
 * Checks the passed response for a valid post and verifies that it matches the
 * requested post ID.
 */
export function parseIndividualPostResponse(data: unknown, postId: number) {
  if (!isPostValid(data) || data.id !== postId) {
    throw new Error('Invalid post response')
  }
  return data
}

/**
 * Checks the passed response for an array of valid comments before the app groups or
 * renders them.
 */
export function parseCommentsResponse(data: unknown) {
  if (!Array.isArray(data) || !data.every(isCommentValid)) {
    throw new Error('Invalid comments response')
  }
  return data
}

/** Checks whether the passed value can be read as an object with unknown fields. */
function isNonNullObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Requires integer post and author IDs and string values for the title and body. */
function isPostValid(value: unknown): value is Post {
  let isValid: boolean

  if (isNonNullObject(value)) {
    const { id, userId, title, body } = value
    const hasValidIds = Number.isSafeInteger(id) && Number.isSafeInteger(userId)
    const hasValidText = typeof title === 'string' && typeof body === 'string'

    isValid = hasValidIds && hasValidText
  } else {
    isValid = false
  }

  return isValid
}

/** Requires integer comment and post IDs and string values for the name, email, and body. */
function isCommentValid(value: unknown): value is Comment {
  let isValid: boolean

  if (isNonNullObject(value)) {
    const { id, postId, name, email, body } = value
    const hasValidIds = Number.isSafeInteger(id) && Number.isSafeInteger(postId)
    const hasValidText =
      typeof name === 'string' &&
      typeof email === 'string' &&
      typeof body === 'string'

    isValid = hasValidIds && hasValidText
  } else {
    isValid = false
  }

  return isValid
}
