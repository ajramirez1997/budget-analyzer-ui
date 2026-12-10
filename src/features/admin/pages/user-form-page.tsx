import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { ArrowLeft } from "lucide-react"
import { Link, Navigate, useNavigate, useOutletContext, useParams } from "react-router-dom"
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
import type { AdminUserInput } from "@/features/admin/api/admin-users-api"
import {
  useAdminUser,
  useCreateAdminUser,
  useUpdateAdminUser,
} from "@/features/admin/hooks/use-admin-users"
import { adminUserSchema, type AdminUserFormValues } from "@/features/auth/schemas/auth-schemas"
import type { User } from "@/features/auth/types/auth-types"
import { ApiError } from "@/lib/api/client"

const emptyValues: AdminUserFormValues = { name: "", email: "", role: "member" }

/**
 * Create/edit screen for managed accounts. Mirrors API rules: the API emails a
 * password setup link on create and a verification link when an email changes;
 * an admin's own role is locked and forced back to their current role.
 */
export function UserFormPage() {
  const currentUser = useOutletContext<User>()
  const { userId } = useParams()
  const isEditing = Boolean(userId)
  const navigate = useNavigate()
  const userQuery = useAdminUser(userId, currentUser.role === "admin" && isEditing)
  const user = userQuery.data
  const createUser = useCreateAdminUser()
  const updateUser = useUpdateAdminUser()
  const activeMutation = isEditing ? updateUser : createUser
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminUserFormValues>({
    resolver: zodResolver(adminUserSchema),
    defaultValues: emptyValues,
  })

  // Re-seeds the form once the loaded user arrives (and on switch to create mode).
  useEffect(() => {
    if (user) {
      reset({ name: user.name, email: user.email, role: user.role })
    } else if (!isEditing) {
      reset(emptyValues)
    }
  }, [isEditing, reset, user])

  if (currentUser.role !== "admin") {
    return <Navigate to="/dashboard" replace />
  }

  const apiError = activeMutation.error instanceof ApiError ? activeMutation.error : undefined
  const fieldErrors = apiError?.fieldErrors ?? {}
  const isSelf = user?.id === currentUser.id

  // Self-edits force the current role back (the select is disabled too);
  // both branches navigate back to the directory with a success message that
  // reflects whether the API could send the setup/verification email.
  const submit = handleSubmit((values) => {
    const userInput: AdminUserInput = {
      ...values,
      role: isSelf ? currentUser.role : values.role,
    }
    if (userId) {
      const emailChanged = values.email.trim().toLowerCase() !== user?.email.toLowerCase()
      updateUser.mutate(
        { id: userId, user: userInput },
        {
          onSuccess: (result) => {
            const successMessage = emailChanged
              ? result.verification_email_sent
                ? "User updated. A verification email was sent to the new address."
                : "User updated, but we couldn't send a verification email. Check SMTP configuration and request another link from the profile."
              : "User updated."
            navigate("/maintenance/users", { replace: true, state: { successMessage } })
          },
        },
      )
      return
    }

    createUser.mutate(userInput, {
      onSuccess: (result) => {
        const successMessage = result.setup_email_sent
          ? "User created. A password setup email was sent."
          : "User created, but the password setup email could not be sent. Check SMTP configuration; the user can request a password reset later."
        navigate("/maintenance/users", { replace: true, state: { successMessage } })
      },
    })
  })

  return (
    <div className="mx-auto max-w-3xl space-y-5 sm:space-y-7">
      <Button asChild variant="ghost" className="-ml-2 h-10 px-2">
        <Link to="/maintenance/users">
          <ArrowLeft aria-hidden="true" />
          Back to users
        </Link>
      </Button>

      <section>
        <p className="text-sm font-medium text-primary">Maintenance / Users</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">
          {isEditing ? "Edit user" : "Create user"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          {isEditing
            ? "Update account details and access. Changing an email address requires verification."
            : "Create an account and choose its access role. A password setup link will be sent by email."}
        </p>
      </section>

      {isEditing && userQuery.isPending && (
        <Card>
          <CardContent className="p-5 text-sm text-muted-foreground">Loading user details...</CardContent>
        </Card>
      )}
      {isEditing && userQuery.isError && (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {userQuery.error.message}
            </Alert>
            <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => void userQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      )}
      {isEditing && !userQuery.isPending && !userQuery.isError && !user && (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              This user could not be found.
            </Alert>
            <Button asChild variant="outline" className="h-11 w-full sm:w-auto">
              <Link to="/maintenance/users">Return to users</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {(!isEditing || user) && (
        <Card>
          <CardHeader className="p-4 sm:p-6 sm:pb-4">
            <CardTitle className="text-base">
              {isEditing ? "Account details" : "New account details"}
            </CardTitle>
            <CardDescription className="leading-6">
              {isEditing
                ? "The user’s existing password and sessions are not changed."
                : "The API generates an initial credential and emails the user a secure setup link."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-4 pt-0 sm:p-6 sm:pt-0">
            {isSelf && (
              <Alert>
                You can update your own name and email here, but your administrator role cannot be changed.
              </Alert>
            )}
            {apiError && (
              <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
                {apiError.status === 409
                  ? "An account with that email address already exists."
                  : apiError.message}
              </Alert>
            )}
            <form className="space-y-5" onSubmit={submit} noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="managed-user-name" className="text-sm font-medium">Name</label>
                  <Input
                    id="managed-user-name"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name || fieldErrors.name)}
                    aria-describedby={errors.name || fieldErrors.name ? "managed-user-name-error" : undefined}
                    {...register("name")}
                  />
                  {(errors.name?.message || fieldErrors.name?.[0]) && (
                    <p id="managed-user-name-error" className="text-sm text-destructive">
                      {errors.name?.message ?? fieldErrors.name?.[0]}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="managed-user-email" className="text-sm font-medium">Email address</label>
                  <Input
                    id="managed-user-email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email || fieldErrors.email)}
                    aria-describedby={errors.email || fieldErrors.email ? "managed-user-email-error" : undefined}
                    {...register("email")}
                  />
                  {(errors.email?.message || fieldErrors.email?.[0]) && (
                    <p id="managed-user-email-error" className="text-sm text-destructive">
                      {errors.email?.message ?? fieldErrors.email?.[0]}
                    </p>
                  )}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="managed-user-role" className="text-sm font-medium">Role</label>
                  <select
                    id="managed-user-role"
                    className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-invalid={Boolean(errors.role || fieldErrors.role)}
                    disabled={isSelf}
                    {...register("role")}
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  {(errors.role?.message || fieldErrors.role?.[0]) && (
                    <p className="text-sm text-destructive">
                      {errors.role?.message ?? fieldErrors.role?.[0]}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <Button asChild variant="outline" className="h-11 w-full sm:w-auto">
                  <Link to="/maintenance/users">Cancel</Link>
                </Button>
                <Button type="submit" className="h-11 w-full sm:w-auto" disabled={activeMutation.isPending}>
                  {activeMutation.isPending
                    ? "Saving..."
                    : isEditing
                      ? "Save changes"
                      : "Create user"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
