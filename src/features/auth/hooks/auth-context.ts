import { createContext, useContext } from "react"

export type AuthContextValue = {
  csrfToken: string | null
  acceptSession: (token: string) => void
  clearSession: () => void
  requireCsrfToken: () => string
}

export const AuthContext = createContext<AuthContextValue | null>(null)

/** Access the session token state; requires an `AuthProvider` above in the tree. */
export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider.")
  }
  return context
}
