export type User = {
  id: string
  name: string
  email: string
  role: "member" | "admin"
  is_active: boolean
  email_verified: boolean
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

export type ProfileUpdate = Pick<User, "name" | "email">

export type ProfileUpdateResult = {
  user: User
  verification_email_sent: boolean
}
