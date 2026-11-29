import { useQuery } from '@tanstack/react-query'

import { fetchUsers } from '../api/posts'
import { userKeys } from '../api/queryKeys'

/** Shares the author directory across the feed and post details. */
export function useUsers() {
  return useQuery({ queryKey: userKeys.directory(), queryFn: fetchUsers })
}
