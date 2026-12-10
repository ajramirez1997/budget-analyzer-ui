import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { PasswordInput } from "@/features/auth/components/password-input"
import { useLogin } from "@/features/auth/hooks/use-auth"
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas/auth-schemas"
import { ApiError } from "@/lib/api/client"

/** Sign-in screen; on success the router's guest layout redirects into the workspace. */
export function LoginPage() {
  const navigate = useNavigate()
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  // Merges zod client errors with the API's per-field validation messages.
  const submit = handleSubmit((values) => {
    login.mutate(values, { onSuccess: () => navigate("/", { replace: true }) })
  })
  const fieldErrors = login.error instanceof ApiError ? login.error.fieldErrors : {}

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Use the email and password associated with your account."
    >
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-7">
          {login.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {login.error.message}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submit} noValidate>
            <div className="space-y-2">
              <label htmlFor="login-email" className="text-sm font-medium">Email address</label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email || fieldErrors.email)}
                aria-describedby={errors.email || fieldErrors.email ? "login-email-error" : undefined}
                {...register("email")}
              />
              {(errors.email?.message || fieldErrors.email?.[0]) && (
                <p id="login-email-error" className="text-sm text-destructive">
                  {errors.email?.message ?? fieldErrors.email?.[0]}
                </p>
              )}
            </div>
            <PasswordInput
              id="login-password"
              label="Password"
              autoComplete="current-password"
              registration={register("password")}
              error={errors.password?.message ?? fieldErrors.password?.[0]}
            />
            <Button type="submit" className="h-11 w-full" disabled={login.isPending}>
              {login.isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          <p className="text-center text-sm">
            <Link to="/forgot-password" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground">
            New to Budget Analyzer?{" "}
            <Link to="/register" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
