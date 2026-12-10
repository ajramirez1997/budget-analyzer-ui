import { useMemo, useState, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/lib/api/client"
import { AuthContext, type AuthContextValue } from "@/features/auth/hooks/auth-context"
import { currentUserQueryKey } from "@/features/auth/hooks/use-current-user"

/**
 * Owns the in-memory CSRF token for the session: mutations accept a freshly
 * issued token via `acceptSession`, and `clearSession` signs the user out of
 * the cache. Never persisted, so tokens cannot leak through browser storage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // The CSRF token lives in memory only. It is re-hydrated from the
  // authenticated session on every load, so it is shared across tabs without
  // being persisted in browser storage.
  const [csrfToken, setCsrfToken] = useState<string | null>(null)

  const value = useMemo<AuthContextValue>(() => {
    const clearSession = () => {
      setCsrfToken(null)
      queryClient.setQueryData(currentUserQueryKey, null)
    }

    return {
      csrfToken,
      acceptSession: (token) => setCsrfToken(token),
      clearSession,
      requireCsrfToken: () => {
        if (!csrfToken) {
          clearSession()
          throw new ApiError(
            "Your session has expired. Sign in again to continue.",
            401,
          )
        }
        return csrfToken
      },
    }
  }, [csrfToken, queryClient])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
