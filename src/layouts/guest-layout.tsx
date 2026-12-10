import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useCurrentUser } from "@/features/auth/hooks/use-current-user"

/**
 * Wraps the auth screens. Mirrors Laravel's `guest` middleware: an
 * already-signed-in user is sent to the workspace, except on token
 * confirmation pages which must stay reachable while signed out or mid-flow.
 */
export function GuestLayout() {
  const currentUser = useCurrentUser()
  const location = useLocation()
  const isTokenConfirmation = ["/verify-email", "/reset-password"].includes(location.pathname)

  if (currentUser.data && !currentUser.isError && !isTokenConfirmation) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
