import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { PasswordInput } from "@/features/auth/components/password-input"
import { useRegister } from "@/features/auth/hooks/use-auth"
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas/auth-schemas"
import { ApiError } from "@/lib/api/client"

/**
 * Account creation screen. A 422 renders a generic banner with per-field
 * details; a 409 explains the email is already taken (mirrors the API's
 * uniqueness rule).
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const registration = useRegister()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  })

  // Maps API error statuses to user-facing copy; field errors are listed
  // under the banner and the requestId supports support-desk tracing. The
  // consent checkboxes gate submission locally — the API only needs the
  // account fields.
  const submit = handleSubmit(
    ({
      ageConfirmed: _age,
      termsAccepted: _terms,
      confirmPassword: _confirm,
      ...account
    }) => {
      registration.mutate(account, { onSuccess: () => navigate("/", { replace: true }) })
    },
  )
  const apiError = registration.error instanceof ApiError ? registration.error : undefined
  const fieldErrors = apiError?.fieldErrors ?? {}
  const errorMessage = apiError?.status === 422
    ? "We couldn't create your account. Check the details below and try again."
    : apiError?.status === 409
      ? "An account with this email address already exists. Try signing in or use another email."
      : registration.error?.message
  // The API reports a 422 for the body itself; skip it so only real fields are listed.
  const errorDetails = Object.entries(fieldErrors)
    .filter(([field]) => field !== "body")
    .flatMap(([field, messages]) =>
      messages.map((message) => ({ field, message })),
    )

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your Budget Analyzer account"
      description="Enter your name, email, and a password of at least 12 characters."
    >
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-7">
          {registration.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              <p className="font-medium">{errorMessage}</p>
              {errorDetails.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {errorDetails.map(({ field, message }, index) => (
                    <li key={`${field}-${index}`}>
                      <span className="capitalize">{field}</span>: {message}
                    </li>
                  ))}
                </ul>
              )}
              {apiError?.requestId && (
                <p className="mt-2 text-xs">
                  Reference ID: <code>{apiError.requestId}</code>
                </p>
              )}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submit} noValidate>
            <div className="space-y-2">
              <label htmlFor="register-name" className="text-sm font-medium">Name</label>
              <Input
                id="register-name"
                autoComplete="name"
                placeholder="Alex Morgan"
                aria-invalid={Boolean(errors.name || fieldErrors.name)}
                aria-describedby={errors.name || fieldErrors.name ? "register-name-error" : undefined}
                {...register("name")}
              />
              {(errors.name?.message || fieldErrors.name?.[0]) && (
                <p id="register-name-error" className="text-sm text-destructive">
                  {errors.name?.message ?? fieldErrors.name?.[0]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label htmlFor="register-email" className="text-sm font-medium">Email address</label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email || fieldErrors.email)}
                aria-describedby={errors.email || fieldErrors.email ? "register-email-error" : undefined}
                {...register("email")}
              />
              {(errors.email?.message || fieldErrors.email?.[0]) && (
                <p id="register-email-error" className="text-sm text-destructive">
                  {errors.email?.message ?? fieldErrors.email?.[0]}
                </p>
              )}
            </div>
            <PasswordInput
              id="register-password"
              label="Password"
              autoComplete="new-password"
              registration={register("password")}
              error={errors.password?.message ?? fieldErrors.password?.[0]}
            />
            <PasswordInput
              id="register-confirm-password"
              label="Confirm password"
              autoComplete="new-password"
              registration={register("confirmPassword")}
              error={
                errors.confirmPassword?.message ?? fieldErrors.confirmPassword?.[0]
              }
            />
            <p className="-mt-3 text-xs leading-5 text-muted-foreground">
              Use 12-128 characters. Your password is never stored by this frontend.
            </p>

            <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-start gap-2">
                <input
                  id="register-age"
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                  aria-invalid={Boolean(errors.ageConfirmed)}
                  {...register("ageConfirmed")}
                />
                <label htmlFor="register-age" className="text-sm leading-5">
                  I confirm I am at least 18 years old
                </label>
              </div>
              {errors.ageConfirmed?.message && (
                <p className="text-sm text-destructive">{errors.ageConfirmed.message}</p>
              )}
              <div className="flex items-start gap-2">
                <input
                  id="register-terms"
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                  aria-invalid={Boolean(errors.termsAccepted)}
                  {...register("termsAccepted")}
                />
                <label htmlFor="register-terms" className="text-sm leading-5">
                  I agree to the{" "}
                  <Link
                    to="/terms"
                    target="_blank"
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/privacy"
                    target="_blank"
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {errors.termsAccepted?.message && (
                <p className="text-sm text-destructive">{errors.termsAccepted.message}</p>
              )}
            </div>

            <Button type="submit" className="h-11 w-full" disabled={registration.isPending}>
              {registration.isPending ? "Creating account..." : "Create account"}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
