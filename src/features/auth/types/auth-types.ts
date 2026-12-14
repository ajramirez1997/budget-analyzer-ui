export type User = {
  id: string
  name: string
  email: string
  role: "member" | "admin"
  is_active: boolean
  email_verified: boolean
  /** Contributes anonymized item prices to nearby-shopper suggestions. */
  share_prices: boolean
  /** Set when the user self-deleted; data is retained for 60 days. */
  deleted_at?: string | null
  /** The email freed at deletion; restored on admin revert. */
  deleted_email?: string | null
  created_at: string
}

export type IssuedSession = {
  user: User
  csrf_token: string
  verification_email_sent?: boolean
}

export type CurrentSession = {
  user: User
  csrf_token: string
}

export type Credentials = {
  email: string
  password: string
}

export type Registration = Credentials & {
  name: string
}

export type PasswordChange = {
  currentPassword: string
  newPassword: string
}

export type TokenConfirmation = {
  token: string
}

export type PasswordResetConfirmation = TokenConfirmation & {
  new_password: string
}

export type ProfileUpdate = Pick<User, "name" | "email"> & {
  share_prices?: boolean
}

export type ProfileUpdateResult = {
  user: User
  verification_email_sent: boolean
}
