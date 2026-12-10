import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { useRequestPasswordReset } from "@/features/auth/hooks/use-auth"
import {
  passwordResetRequestSchema,
  type PasswordResetRequestValues,
} from "@/features/auth/schemas/auth-schemas"

/**
 * Requests a password reset link. The confirmation deliberately shows the same
 * message regardless of whether the account exists, matching the API's
 * anti-enumeration behavior.
 */
export function ForgotPasswordPage() {
  const requestReset = useRequestPasswordReset()
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordResetRequestValues>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: "" },
  })

  const submit = handleSubmit(({ email }) => {
    setSubmittedEmail(null)
    requestReset.mutate(email, { onSuccess: () => setSubmittedEmail(email) })
  })

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      description="Enter the email address on your account and we’ll send a reset link if it exists."
    >
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-7">
          {submittedEmail && (
            <Alert className="border-primary/25 bg-accent text-accent-foreground">
              If an account exists for <strong>{submittedEmail}</strong>, a password reset email will be sent.
              Check your inbox and spam folder.
            </Alert>
          )}
          {requestReset.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {requestReset.error.message}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submit} noValidate>
            <div className="space-y-2">
              <label htmlFor="forgot-email" className="text-sm font-medium">Email address</label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "forgot-email-error" : undefined}
                {...register("email")}
              />
              {errors.email?.message && (
                <p id="forgot-email-error" className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full" disabled={requestReset.isPending}>
              {requestReset.isPending ? "Sending request..." : "Send reset link"}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Remembered your password?{" "}
            <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
