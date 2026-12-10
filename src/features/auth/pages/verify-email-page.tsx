import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, MailCheck } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { confirmEmailVerification } from "@/features/auth/api/auth-api"
import { currentUserQueryKey } from "@/features/auth/hooks/use-current-user"

/**
 * Confirms an email verification token from the emailed link. Without a token
 * (e.g. the link was mangled) it explains how to request a new email instead.
 */
export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const token = searchParams.get("token")
  const verification = useMutation({
    mutationFn: confirmEmailVerification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: currentUserQueryKey }),
  })

  return (
    <AuthShell
      eyebrow="Account verification"
      title="Confirm your email"
      description="Confirm that you can receive messages at this email address."
    >
      <Card>
        <CardContent className="space-y-5 p-4 text-center sm:p-7">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            {verification.isSuccess
              ? <CheckCircle2 size={22} aria-hidden="true" />
              : <MailCheck size={22} aria-hidden="true" />}
          </span>
          {verification.isSuccess ? (
            <>
              <div>
                <h3 className="font-semibold">Email confirmed</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your email verification was accepted by the API.
                </p>
              </div>
              <Button asChild className="h-11 w-full">
                <Link to="/login">Continue to sign in</Link>
              </Button>
            </>
          ) : (
            <>
              {verification.isError && (
                <Alert className="border-destructive/25 bg-destructive/5 text-left text-destructive">
                  {verification.error.message}
                </Alert>
              )}
              {!token ? (
                <Alert className="text-left">
                  No verification token was provided. Sign in and request a new verification email from your profile.
                </Alert>
              ) : (
                <Button
                  type="button"
                  className="h-11 w-full"
                  disabled={verification.isPending}
                  onClick={() => verification.mutate({ token })}
                >
                  {verification.isPending ? "Confirming..." : "Confirm email"}
                </Button>
              )}
              <Button asChild variant="outline" className="h-11 w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  )
}
