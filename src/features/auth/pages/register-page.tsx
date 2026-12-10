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
  // under the banner and the requestId supports support-desk tracing.
  const submit = handleSubmit((values) => {
    registration.mutate(values, { onSuccess: () => navigate("/", { replace: true }) })
  })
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
            <p className="-mt-3 text-xs leading-5 text-muted-foreground">
              Use 12â€“128 characters. Your password is never stored by this frontend.
            </p>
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
