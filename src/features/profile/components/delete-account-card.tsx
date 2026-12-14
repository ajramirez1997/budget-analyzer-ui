import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { deleteOwnAccount } from "@/features/auth/api/auth-api"
import { useAuthContext } from "@/features/auth/hooks/auth-context"

const CONFIRM_PHRASE = "DELETE"

/**
 * Danger zone: self-service account deletion. Deletion locks the account
 * immediately, signs the user out everywhere, and schedules permanent data
 * removal after 60 days (an admin can restore within the window). Requires
 * typing DELETE to confirm.
 */
export function DeleteAccountCard({ email }: { email: string }) {
  const navigate = useNavigate()
  const { csrfToken, clearSession } = useAuthContext()
  const [confirmText, setConfirmText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const deleteAccount = async () => {
    if (confirmText !== CONFIRM_PHRASE) {
      setError("Type DELETE to confirm.")
      return
    }
    setError(null)
    setIsDeleting(true)
    try {
      await deleteOwnAccount(csrfToken ?? "")
      clearSession()
      navigate("/login", { replace: true })
    } catch {
      setError("Could not delete the account. Please try again.")
      setIsDeleting(false)
    }
  }

  return (
    <Card className="border-rose-200 dark:border-rose-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-destructive">
          <TriangleAlert className="size-4" aria-hidden="true" />
          Danger zone
        </CardTitle>
        <CardDescription>
          Permanently delete your account. Your data is retained for 60 days in
          case you change your mind (an admin can restore it), then erased for
          good. Registering again with the same email starts a fresh account.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid gap-2">
          <Label htmlFor="delete-account-confirm">
            Type <span className="font-mono font-semibold">DELETE</span> to confirm
            <span className="text-muted-foreground"> ({email})</span>
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              id="delete-account-confirm"
              value={confirmText}
              onChange={(event) => {
                setConfirmText(event.target.value)
                setError(null)
              }}
              autoComplete="off"
              className="flex-1"
            />
            <Button
              type="button"
              variant="destructive"
              onClick={() => void deleteAccount()}
              disabled={isDeleting}
            >
              <TriangleAlert aria-hidden="true" />
              {isDeleting ? "Deleting..." : "Delete account"}
            </Button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
