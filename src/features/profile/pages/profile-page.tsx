import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRound, Monitor, Moon, Sun } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useOutletContext } from "react-router-dom"
import { useTheme } from "@/app/use-theme"
import type { Theme } from "@/app/theme-context"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/features/auth/components/password-input"
import { VerificationNotice } from "@/features/auth/components/verification-notice"
import { useChangePassword, useUpdateProfile } from "@/features/auth/hooks/use-auth"
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
  profileSchema,
  type ProfileFormValues,
} from "@/features/auth/schemas/auth-schemas"
import type { User } from "@/features/auth/types/auth-types"
import { ApiError } from "@/lib/api/client"
import { cn } from "@/lib/utils"

/**
 * Account settings: profile details, password change, and appearance. An email
 * change requires re-verification, so the success message reports whether a
 * verification link was sent to the new address.
 */
export function ProfilePage() {
  const user = useOutletContext<User>()
  const changePassword = useChangePassword()
  const updateProfile = useUpdateProfile()
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [profileSuccessMessage, setProfileSuccessMessage] = useState<string | null>(null)
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  })

  // Saves profile changes; the message distinguishes a plain save from an
  // email change that needs (or failed to get) a verification link.
  const submitProfile = handleProfileSubmit((values) => {
    setProfileSuccessMessage(null)
    const emailChanged = values.email.trim().toLowerCase() !== user.email.toLowerCase()
    updateProfile.mutate(values, {
      onSuccess: (result) => {
        resetProfile({ name: result.user.name, email: result.user.email })
        setProfileSuccessMessage(
          emailChanged
            ? result.verification_email_sent
              ? "Profile saved. A verification link was sent to your new email address."
              : "Profile saved, but we couldn't send a verification link. You can try again below."
            : "Profile details saved.",
        )
      },
    })
  })

  // A wrong current password comes back as an API field error rather than a
  // thrown session failure, so it is rendered inline.
  const submit = handleSubmit(({ currentPassword, newPassword }) => {
    setSuccessMessage(null)
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          reset()
          setSuccessMessage("Password changed. Your other active sessions have been revoked.")
        },
      },
    )
  })
  const fieldErrors = changePassword.error instanceof ApiError
    ? changePassword.error.fieldErrors
    : {}
  const profileFieldErrors = updateProfile.error instanceof ApiError
    ? updateProfile.error.fieldErrors
    : {}

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:gap-8 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Account</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your profile</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">
            Manage your name, email address, and password.
          </p>
        </div>
      </div>

      <VerificationNotice user={user} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile details</CardTitle>
          <CardDescription>
            Changing your email address requires verifying the new address.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {profileSuccessMessage && (
            <Alert className="border-primary/25 bg-accent text-accent-foreground">
              {profileSuccessMessage}
            </Alert>
          )}
          {updateProfile.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {updateProfile.error instanceof ApiError && updateProfile.error.status === 409
                ? "That email address is already associated with another account."
                : updateProfile.error.message}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submitProfile} noValidate>
            <div className="space-y-2">
              <label htmlFor="profile-name" className="text-sm font-medium">Name</label>
              <Input
                id="profile-name"
                autoComplete="name"
                aria-invalid={Boolean(profileErrors.name || profileFieldErrors.name)}
                aria-describedby={profileErrors.name || profileFieldErrors.name ? "profile-name-error" : undefined}
                {...registerProfile("name")}
              />
              {(profileErrors.name?.message || profileFieldErrors.name?.[0]) && (
                <p id="profile-name-error" className="text-sm text-destructive">
                  {profileErrors.name?.message ?? profileFieldErrors.name?.[0]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label htmlFor="profile-email" className="text-sm font-medium">Email address</label>
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(profileErrors.email || profileFieldErrors.email)}
                aria-describedby={profileErrors.email || profileFieldErrors.email ? "profile-email-error" : undefined}
                {...registerProfile("email")}
              />
              {(profileErrors.email?.message || profileFieldErrors.email?.[0]) && (
                <p id="profile-email-error" className="text-sm text-destructive">
                  {profileErrors.email?.message ?? profileFieldErrors.email?.[0]}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving profile..." : "Save profile"}
            </Button>
          </form>
          <dl className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Role</dt>
              <dd className="text-sm font-medium">{user.role}</dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">User ID</dt>
              <dd className="break-all font-mono text-xs text-muted-foreground">{user.id}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card>
        <CardHeader>
          <span className="mb-2 grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
            <KeyRound size={19} aria-hidden="true" />
          </span>
          <CardTitle className="text-base">Change password</CardTitle>
          <CardDescription>
            Confirm your current password. This action rotates your session and revokes other sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {successMessage && <Alert className="border-primary/25 bg-accent text-accent-foreground">{successMessage}</Alert>}
          {changePassword.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {changePassword.error.message}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submit} noValidate>
            <PasswordInput
              id="current-password"
              label="Current password"
              autoComplete="current-password"
              registration={register("currentPassword")}
              error={errors.currentPassword?.message ?? fieldErrors.current_password?.[0]}
            />
            <PasswordInput
              id="new-password"
              label="New password"
              autoComplete="new-password"
              registration={register("newPassword")}
              error={errors.newPassword?.message ?? fieldErrors.new_password?.[0]}
            />
            <PasswordInput
              id="confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              registration={register("confirmPassword")}
              error={errors.confirmPassword?.message}
            />
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={changePassword.isPending}>
              {changePassword.isPending ? "Updating password..." : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance settings</CardTitle>
          <CardDescription>Update the appearance settings for your account</CardDescription>
        </CardHeader>
        <CardContent>
          <AppearanceTabs />
        </CardContent>
      </Card>
      </div>
    </div>
  )
}

/** Light/dark/system selector that persists through the theme provider. */
function AppearanceTabs({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()

  const tabs: { value: Theme; icon: typeof Sun; label: string }[] = [
    { value: "light", icon: Sun, label: "Light" },
    { value: "dark", icon: Moon, label: "Dark" },
    { value: "system", icon: Monitor, label: "System" },
  ]

  return (
    <div className={cn("inline-flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800", className)}>
      {tabs.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          className={cn(
            "flex items-center rounded-md px-3.5 py-1.5 transition-colors",
            theme === value
              ? "bg-white shadow-xs dark:bg-neutral-700 dark:text-neutral-100"
              : "text-neutral-500 hover:bg-neutral-200/60 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-700/60",
          )}
        >
          <Icon className="-ml-1 h-4 w-4" aria-hidden="true" />
          <span className="ml-1.5 text-sm">{label}</span>
        </button>
      ))}
    </div>
  )
}
