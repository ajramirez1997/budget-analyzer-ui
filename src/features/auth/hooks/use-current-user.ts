import { useQuery } from "@tanstack/react-query"
import { getCurrentUser } from "@/features/auth/api/auth-api"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import { ApiError } from "@/lib/api/client"
import type { User } from "@/features/auth/types/auth-types"

/** Shared cache key for the signed-in user; used by every auth mutation. */
export const currentUserQueryKey = ["auth", "current-user"] as const

/**
 * Queries `GET /auth/me` to resolve the signed-in user. On success it
 * re-hydrates the in-memory CSRF token; on 401 it clears the session. Not
 * retried (auth failures are terminal) and refetched on window focus so
 * revocations elsewhere are picked up quickly.
 */
export function useCurrentUser() {
  const { acceptSession, clearSession } = useAuthContext()

  return useQuery<User | null>({
    queryKey: currentUserQueryKey,
    queryFn: async ({ signal }) => {
      try {
        const session = await getCurrentUser(signal)
        // Re-hydrate the CSRF token from the server session so every tab can
        // perform authenticated writes without relying on browser storage.
        acceptSession(session.csrf_token)
        return session.user
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearSession()
        }
        throw error
      }
    },
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
    refetchOnWindowFocus: true,
  })
}
