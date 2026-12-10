import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

type ConfirmDialogProps = {
  /** The element that opens the dialog, usually a destructive-looking button. */
  trigger: React.ReactNode
  /** The question shown as the dialog title, e.g. "Delete this expense?". */
  title: string
  /** What the action does and why it needs confirming. */
  description: string
  /** Label for the confirming button; defaults to "Confirm". */
  confirmLabel?: string
  /** Label for the dismissing button; defaults to "Cancel". */
  cancelLabel?: string
  /** Runs when the user confirms; the dialog closes itself afterwards. */
  onConfirm: () => void
  /** Disables both buttons and shows a spinner while the action is pending. */
  loading?: boolean
}

/**
 * Reusable in-app replacement for `window.confirm`: renders the trigger and
 * opens a modal confirmation with a destructive confirm button, keeping
 * focus, Escape, and screen-reader semantics handled by the alert dialog.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button type="button" variant="outline" disabled={loading}>
              {cancelLabel}
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button type="button" variant="destructive" onClick={onConfirm} disabled={loading}>
              {loading && (
                <span
                  className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                  aria-hidden="true"
                />
              )}
              {confirmLabel}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
