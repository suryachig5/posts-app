import { useQuery } from '@tanstack/react-query'

import { fetchUsers } from '../api/posts'
import { userKeys } from '../api/queryKeys'

/**
 * Loads the shared user directory for author names on posts and options in the feed
 * filter.
 */
export function useUsers() {
  return useQuery({ queryKey: userKeys.directory(), queryFn: fetchUsers })
}
