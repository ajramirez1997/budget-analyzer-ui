import { useCallback } from "react"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import { ApiError } from "@/lib/api/client"

/** Type guard: true when the API rejected the request as unauthenticated (401). */
export function isUnauthorizedError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 401
}

/**
 * Returns an error handler that clears the local session whenever the API
 * reports that the session is no longer valid. The authenticated layout then
 * redirects to the sign-in page.
 */
export function useSessionGuard() {
  const { clearSession } = useAuthContext()

  return useCallback(
    (error: Error) => {
      if (isUnauthorizedError(error)) {
        clearSession()
      }
    },
    [clearSession],
  )
}
