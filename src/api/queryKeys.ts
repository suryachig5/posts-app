/**
 * Defines cache keys for post pages and individual posts. Search and author filters
 * are part of the paginated key.
 */
export const postKeys = {
  pages: () => ['posts', 'pages'] as const,
  paged: (search: string, userId: number | null) =>
    [...postKeys.pages(), { search, userId }] as const,
  detail: (postId: number) => ['posts', 'detail', postId] as const,
}

/**
 * Defines cache keys for comment batches and individual threads. Batch keys sort and
 * deduplicate the passed post IDs so equivalent requests share a cache entry.
 */
export const commentKeys = {
  batches: () => ['comments', 'batch'] as const,
  batch: (postIds: readonly number[]) =>
    [
      ...commentKeys.batches(),
      [...new Set(postIds)].sort((a, b) => a - b),
    ] as const,
  byPost: (postId: number) => ['comments', 'detail', postId] as const,
}

/** Provides one cache key for the user directory shared by the feed and post details. */
export const userKeys = {
  directory: () => ['users', 'directory'] as const,
}
