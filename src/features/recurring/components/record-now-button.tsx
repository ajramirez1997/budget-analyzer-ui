import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { useRunRecurringNow } from "@/features/recurring/hooks/use-recurring"
import type { RecurringRule } from "@/features/recurring/types/recurring-types"
import { cn } from "@/lib/utils"

type RecordNowButtonProps = {
  /** The rule whose next occurrence is posted immediately. */
  rule: RecurringRule
  /** Extra classes for the button itself. */
  className?: string
}

/**
 * "Record now" for one recurring rule: posts the occurrence through
 * `POST /recurring/:id/run-now` — the API creates the transaction itself, so
 * there is nothing to fill in — and reports the result inline instead of
 * navigating to the expense form. While pending the button shows a spinner;
 * success ("Expense recorded.") and API errors render beneath the button, and
 * the hook invalidates the transactions, dashboard, and recurring caches.
 */
export function RecordNowButton({ rule, className }: RecordNowButtonProps) {
  const csrfToken = useCsrfToken()
  const runNow = useRunRecurringNow(csrfToken)
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  const record = () => {
    setFeedback(null)
    runNow.mutate(rule.id, {
      onSuccess: () => setFeedback({ ok: true, message: "Expense recorded." }),
      onError: (error) => setFeedback({ ok: false, message: error.message }),
    })
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={className}
        onClick={record}
        disabled={runNow.isPending}
      >
        {runNow.isPending && (
          <span
            className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
            aria-hidden="true"
          />
        )}
        Record now
      </Button>
      {feedback && (
        <p
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "text-xs font-medium",
            feedback.ok
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-destructive",
          )}
        >
          {feedback.message}
        </p>
      )}
    </div>
  )
}
