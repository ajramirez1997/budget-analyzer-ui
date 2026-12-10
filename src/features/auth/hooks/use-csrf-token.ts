import { useAuthContext } from "@/features/auth/hooks/auth-context"

/**
 * Returns the in-memory CSRF token required by every mutating request, or
 * throws (clearing the session) when the token has not been hydrated yet.
 */
export function useCsrfToken(): string {
  const { requireCsrfToken } = useAuthContext()
  return requireCsrfToken()
}