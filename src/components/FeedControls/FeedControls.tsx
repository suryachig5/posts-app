import { Heart, LayoutList } from 'lucide-react'

import { Dropdown } from '../Dropdown/Dropdown'
import { FilterButton } from '../FilterButton/FilterButton'
import { SearchField } from '../SearchField/SearchField'

import type { Ref } from 'react'

import styles from './FeedControls.module.scss'

interface FeedControlsProps {
  controlsRef?: Ref<HTMLDivElement>
  showCompactTitle: boolean
  pinned: boolean
  userOptions: { value: string; label: string }[]
  userId: number | null
  onChangeUser: (userId: number | null) => void
  search: string
  favoritesOnly: boolean
  onSearch: (value: string) => void
  onChangeFilter: (favoritesOnly: boolean) => void
}

/**
 * Groups search, author, and Favorites filters in the sticky toolbar. The passed
 * scroll state controls the compact title and divider.
 */
export function FeedControls({
  controlsRef,
  showCompactTitle,
  pinned,
  userOptions,
  userId,
  onChangeUser,
  search,
  favoritesOnly,
  onSearch,
  onChangeFilter,
}: FeedControlsProps) {
  const userName = userOptions.find(
    ({ value }) => value === String(userId),
  )?.label

  return (
    <div
      ref={controlsRef}
      className={styles.controls}
      data-compact-title={showCompactTitle}
      data-pinned={pinned}
    >
      <span className={styles.title} aria-hidden="true">
        Posts
      </span>
      <SearchField
        label="Search posts"
        placeholder={getSearchPlaceholder(favoritesOnly, userName)}
        value={search}
        onChange={onSearch}
      />
      <div
        className={styles.filters}
        data-favorites-only={favoritesOnly}
        role="group"
        aria-label="Filter posts"
      >
        <FilterButton
          icon={<LayoutList size={16} />}
          text="All posts"
          selected={!favoritesOnly}
          onClick={showAllPosts}
        />
        <FilterButton
          icon={<Heart size={16} />}
          text="Favorites"
          selected={favoritesOnly}
          onClick={showFavorites}
        />
      </div>
      <div className={styles.userFilter}>
        <Dropdown
          label="Filter by user"
          value={userId === null ? '' : String(userId)}
          options={[{ value: '', label: 'All users' }, ...userOptions]}
          onChange={changeUser}
        />
      </div>
    </div>
  )

  function showAllPosts() {
    onChangeFilter(false)
  }

  function showFavorites() {
    onChangeFilter(true)
  }

  function changeUser(value: string) {
    onChangeUser(value === '' ? null : Number(value))
  }
}

function getSearchPlaceholder(
  favoritesOnly: boolean,
  userName: string | undefined,
) {
  if (!userName) {
    return favoritesOnly ? 'Search favorite posts…' : 'Search posts…'
  }

  return favoritesOnly
    ? `Search favorite posts by ${userName}…`
    : `Search posts by ${userName}…`
}
