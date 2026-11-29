import { expect, it } from 'vitest'

import { POSTS_PAGE_SIZE } from '../constants/feedLimits'
import { QUERY_STALE_TIME_MS } from '../constants/queryTimes'
import { firstComment, secondComment } from '../test/mockData'
import {
  countCommentsByPost,
  planCommentBatches,
  resolveCount,
} from './feedComments'

it('counts comments separately for each post in a batch', () => {
  expect(
    countCommentsByPost([
      firstComment,
      secondComment,
      { ...firstComment, id: 99 },
    ]),
  ).toEqual(
    new Map([
      [firstComment.postId, 2],
      [secondComment.postId, 1],
    ]),
  )
})

it('skips empty pages and groups stale favorites into page-sized requests', () => {
  const staleIds = Array.from(
    { length: POSTS_PAGE_SIZE + 1 },
    (_, index) => index + 5,
  )

  expect(
    planCommentBatches({
      pageIds: [[1, 2], [], [3, 4]],
      staleIds,
      favoriteIds: new Set([2]),
    }),
  ).toEqual([
    { postIds: [1, 2], refetchInterval: QUERY_STALE_TIME_MS },
    { postIds: [3, 4], refetchInterval: false },
    { postIds: staleIds.slice(0, POSTS_PAGE_SIZE), refetchInterval: false },
    { postIds: staleIds.slice(POSTS_PAGE_SIZE), refetchInterval: false },
  ])
})

it('keeps the newer count and prefers a current zero when timestamps match', () => {
  const current = { count: 0, updatedAt: 100 }
  expect(resolveCount(current, { count: 5, updatedAt: 101 })).toBe(5)
  expect(resolveCount(current, { count: 5, updatedAt: 100 })).toBe(0)
  expect(resolveCount(undefined, undefined)).toBeUndefined()
})
