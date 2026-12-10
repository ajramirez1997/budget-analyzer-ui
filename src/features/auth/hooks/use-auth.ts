import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  changePassword,
  login,
  logout,
  requestEmailVerification,
  requestPasswordReset,
  register,
  updateProfile,
} from "@/features/auth/api/auth-api"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import { useSessionGuard } from "@/features/auth/hooks/use-session-guard"
import { currentUserQueryKey } from "@/features/auth/hooks/use-current-user"
import type {
  Credentials,
  PasswordChange,
  ProfileUpdate,
  Registration,
} from "@/features/auth/types/auth-types"

/** Mutates `POST /auth/login`: stores the CSRF token and seeds the current-user cache. */
export function useLogin() {
  const queryClient = useQueryClient()
  const { acceptSession } = useAuthContext()

  return useMutation({
    mutationFn: (credentials: Credentials) => login(credentials),
    onMutate: () => queryClient.cancelQueries({ queryKey: currentUserQueryKey }),
    onSuccess: (session) => {
      acceptSession(session.csrf_token)
      queryClient.setQueryData(currentUserQueryKey, session.user)
    },
  })
}

/** Mutates `POST /auth/register`: issues a session right away, same as login. */
export function useRegister() {
  const queryClient = useQueryClient()
  const { acceptSession } = useAuthContext()

  return useMutation({
    mutationFn: (credentials: Registration) => register(credentials),
    onMutate: () => queryClient.cancelQueries({ queryKey: currentUserQueryKey }),
    onSuccess: (session) => {
      acceptSession(session.csrf_token)
      queryClient.setQueryData(currentUserQueryKey, session.user)
    },
  })
}

/** Mutates `POST /auth/logout`: clears the local session on success or 401. */
export function useLogout() {
  const { requireCsrfToken, clearSession } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: () => logout(requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: () => clearSession(),
  })
}

export function useChangePassword() {
  const queryClient = useQueryClient()
  const { requireCsrfToken, acceptSession } = useAuthContext()

  return useMutation({
    // A 401 here means the current password is wrong, not that the session
    // expired, so it must not trigger a sign-out.
    mutationFn: (passwordChange: PasswordChange) =>
      changePassword(passwordChange, requireCsrfToken()),
    onSuccess: (session) => {
      acceptSession(session.csrf_token)
      queryClient.setQueryData(currentUserQueryKey, session.user)
    },
  })
}

/** Mutates `PATCH /auth/me`: writes the returned user into the current-user cache. */
export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (profile: ProfileUpdate) => updateProfile(profile, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: ({ user }) => queryClient.setQueryData(currentUserQueryKey, user),
  })
}

/** Mutates `POST /auth/email-verification/request`: refreshes the user's verification state. */
export function useRequestEmailVerification() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: () => requestEmailVerification(requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: currentUserQueryKey }),
  })
}

/** Mutates `POST /auth/password-reset/request`: no session state is touched. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => requestPasswordReset(email),
  })
}
