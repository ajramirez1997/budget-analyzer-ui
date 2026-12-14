import { apiRequest, ApiError } from "@/lib/api/client"
import type {
  Credentials,
  CurrentSession,
  IssuedSession,
  PasswordChange,
  PasswordResetConfirmation,
  ProfileUpdate,
  ProfileUpdateResult,
  Registration,
  TokenConfirmation,
} from "@/features/auth/types/auth-types"

type EmptyData = Record<string, never>

/** `POST /auth/register` — creates the account and immediately issues a session. */
export function register(credentials: Registration): Promise<IssuedSession> {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
}

/** `POST /auth/login` — exchanges credentials for a session (cookie + CSRF token). */
export function login(credentials: Credentials): Promise<IssuedSession> {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
}

/**
 * `GET /auth/me` — the current session (user + fresh CSRF token); also serves
 * as the session probe used by layouts and guards. Validates the envelope's
 * shape so a malformed response fails like an API error.
 */
export async function getCurrentUser(signal?: AbortSignal): Promise<CurrentSession> {
  const session = await apiRequest<CurrentSession>("/auth/me", { signal })
  if (
    typeof session !== "object" ||
    session === null ||
    typeof session.user !== "object" ||
    session.user === null ||
    typeof session.csrf_token !== "string"
  ) {
    throw new ApiError(
      "The server returned an unexpected session response.",
      502,
    )
  }
  return session
}

/**
 * `PATCH /auth/me` — updates name/email; an email change re-verifies, and the
 * result reports whether a verification email was sent.
 */
export function updateProfile(
  profile: ProfileUpdate,
  csrfToken: string,
): Promise<ProfileUpdateResult> {
  return apiRequest("/auth/me", {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(profile),
  })
}

/** `POST /auth/logout` - revokes the current session cookie. */
export function logout(csrfToken: string): Promise<EmptyData> {
  return apiRequest("/auth/logout", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `DELETE /auth/me` - self-service account deletion: locks the account,
 * kills every session, and schedules data purge after 60 days.
 */
export function deleteOwnAccount(csrfToken: string): Promise<EmptyData> {
  return apiRequest("/auth/me", {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `POST /auth/password/change` — rotates the password; the API issues a fresh
 * session and revokes all other active sessions.
 */
export function changePassword(
  passwordChange: PasswordChange,
  csrfToken: string,
): Promise<IssuedSession> {
  return apiRequest("/auth/password/change", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify({
      current_password: passwordChange.currentPassword,
      new_password: passwordChange.newPassword,
    }),
  })
}

/** `POST /auth/email-verification/confirm` — consumes the emailed token. */
export function confirmEmailVerification(
  confirmation: TokenConfirmation,
): Promise<EmptyData> {
  return apiRequest("/auth/email-verification/confirm", {
    method: "POST",
    body: JSON.stringify(confirmation),
  })
}

/** `POST /auth/password-reset/confirm` — sets a new password using the emailed token. */
export function confirmPasswordReset(
  confirmation: PasswordResetConfirmation,
): Promise<EmptyData> {
  return apiRequest("/auth/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify(confirmation),
  })
}

/**
 * `POST /auth/password-reset/request` — always succeeds to avoid revealing
 * whether the email exists; `sent` is never exposed to the caller.
 */
export function requestPasswordReset(email: string): Promise<EmptyData> {
  return apiRequest("/auth/password-reset/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

/**
 * `POST /auth/email-verification/request` — resends the verification link;
 * `sent` is false when the address is already verified.
 */
export function requestEmailVerification(csrfToken: string): Promise<{ sent: boolean }> {
  return apiRequest("/auth/email-verification/request", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}
