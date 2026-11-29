import type { Post } from '../api/posts'
import type { Favorite } from '../store/favorites'

interface PostsPageDisplayOptions {
  entries: Post[]
  favorites: Favorite[]
  search: string
  favoritesOnly: boolean
  userId: number | null
}

/**
 * Matches saved favorites with loaded posts, then applies the passed search and author
 * filters. Also returns the available author IDs and whether to show the favorites
 * preview.
 */
export function getPostsPageDisplayData(options: PostsPageDisplayOptions) {
  const { entries, favorites, search, favoritesOnly, userId } = options
  const normalizedSearchValue = search.trim().toLowerCase()
  const favoritePosts = getFavoritePosts(entries, favorites)
  const scopedPosts = favoritesOnly ? favoritePosts : entries
  const userIds = getUserIds(scopedPosts)
  const selectedUserId =
    userId !== null && userIds.includes(userId) ? userId : null
  const visiblePosts = getMatchingPosts(
    scopedPosts,
    normalizedSearchValue,
    selectedUserId,
  )
  const showPreview =
    !favoritesOnly && !normalizedSearchValue && favoritePosts.length > 0
  return {
    favoritePosts,
    normalizedSearchValue,
    selectedUserId,
    showPreview,
    userIds,
    visiblePosts,
  }
}

function getUserIds(posts: Post[]) {
  return [...new Set(posts.map(({ userId }) => userId))].sort(
    (firstUserId, secondUserId) => firstUserId - secondUserId,
  )
}

function getFavoritePosts(posts: Post[], favorites: Favorite[]) {
  const postById = new Map(posts.map((post) => [post.id, post]))
  return favorites.map(({ id, post }) => postById.get(id) ?? post)
}

function getMatchingPosts(
  posts: Post[],
  normalizedSearchValue: string,
  userId: number | null,
) {
  return posts.filter((post) => {
    if (userId !== null && post.userId !== userId) return false
    const { title, body } = post
    return (
      title.toLowerCase().includes(normalizedSearchValue) ||
      body.toLowerCase().includes(normalizedSearchValue)
    )
  })
}
