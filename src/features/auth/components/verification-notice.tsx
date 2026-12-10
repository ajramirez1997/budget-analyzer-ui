import { MailCheck } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useRequestEmailVerification } from "@/features/auth/hooks/use-auth"
import type { User } from "@/features/auth/types/auth-types"

/** Banner prompting unverified users to (re)send the verification email; hidden once verified. */
export function VerificationNotice({ user }: { user: User }) {
  const request = useRequestEmailVerification()

  if (user.email_verified) {
    return null
  }

  return (
    <Alert className="flex flex-col gap-3 border-primary/25 bg-accent text-accent-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <MailCheck size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-medium">Verify your email address</p>
          <p className="mt-1 text-sm">
            Your account email is not verified. Request a confirmation link to {user.email}.
          </p>
          {request.isSuccess && (
            <p className="mt-1 text-sm">
              {request.data.sent
                ? "Verification email sent. Check your inbox and spam folder."
                : "This email address is already verified."}
            </p>
          )}
          {request.isError && (
            <p className="mt-1 text-sm text-destructive">{request.error.message}</p>
          )}
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-11 w-full shrink-0 sm:w-auto"
        disabled={request.isPending}
        onClick={() => request.mutate()}
      >
        {request.isPending
          ? "Sending..."
          : request.isSuccess && request.data.sent
            ? "Send another"
            : "Send verification email"}
      </Button>
    </Alert>
  )
}
