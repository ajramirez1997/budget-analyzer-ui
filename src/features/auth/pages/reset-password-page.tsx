import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { Link, useSearchParams } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { PasswordInput } from "@/features/auth/components/password-input"
import { confirmPasswordReset } from "@/features/auth/api/auth-api"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/features/auth/schemas/auth-schemas"

/**
 * Sets a new password using the token from the emailed link. On success the
 * local session is cleared because the API revokes all existing sessions.
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const { clearSession } = useAuthContext()
  const token = searchParams.get("token") ?? ""
  const reset = useMutation({
    mutationFn: confirmPasswordReset,
    onSuccess: () => clearSession(),
  })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, newPassword: "", confirmPassword: "" },
  })

  const submit = handleSubmit(({ token: submittedToken, newPassword }) => {
    reset.mutate({ token: submittedToken, new_password: newPassword })
  })

  return (
    <AuthShell
      eyebrow="Account recovery"
      title={reset.isSuccess ? "Password updated" : "Choose a new password"}
      description="Choose a new password using the secure link sent to your email."
    >
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-7">
          {reset.isSuccess ? (
            <>
              <p className="text-sm text-muted-foreground">
                Your password was reset and existing sessions were revoked.
              </p>
              <Button asChild className="h-11 w-full">
                <Link to="/login">Return to sign in</Link>
              </Button>
            </>
          ) : (
            <>
              {reset.isError && (
                <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
                  {reset.error.message}
                </Alert>
              )}
              <form className="space-y-5" onSubmit={submit} noValidate>
                <PasswordInput
                  id="reset-password"
                  label="New password"
                  autoComplete="new-password"
                  registration={register("newPassword")}
                  error={errors.newPassword?.message}
                />
                <PasswordInput
                  id="reset-confirm-password"
                  label="Confirm new password"
                  autoComplete="new-password"
                  registration={register("confirmPassword")}
                  error={errors.confirmPassword?.message}
                />
                <Button type="submit" className="h-11 w-full" disabled={reset.isPending}>
                  {reset.isPending ? "Updating password..." : "Update password"}
                </Button>
              </form>
            </>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  )
}
