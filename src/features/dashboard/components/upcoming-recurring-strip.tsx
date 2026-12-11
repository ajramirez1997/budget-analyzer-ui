import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { RecordNowButton } from "@/features/recurring/components/record-now-button"
import {
  useSkipRecurringOccurrence,
  useUpcomingRecurring,
} from "@/features/recurring/hooks/use-recurring"
import { isOverdue, upcomingDueLabel } from "@/features/recurring/lib/recurring-format"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Slim dashboard card listing recurring rules that are due within 5 days or
 * overdue, placed above the recent-transactions card. Renders nothing while
 * the feed is loading or when no rule is due, so quiet days stay clean.
 * Clicking a row navigates to the recurring page.
 */
export function UpcomingRecurringStrip() {
  const navigate = useNavigate()
  const csrfToken = useCsrfToken()
  const { data } = useUpcomingRecurring()
  const skipOccurrence = useSkipRecurringOccurrence(csrfToken)

  const dueRules = data ? data.upcoming.concat(data.overdue) : []

  if (dueRules.length === 0) {
    return null
  }

  return (
    <Card className="gap-4 py-5">
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-1.5">
          <CardTitle className="text-base">Upcoming recurring</CardTitle>
          <CardDescription>Scheduled expenses due soon or overdue</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/recurring")}>
          View all
        </Button>
      </CardHeader>
      <CardContent className="gap-1">
        {dueRules.map((rule) => {
          const overdue = isOverdue(rule)

          return (
            <div
              key={rule.id}
              className={cn(
                "flex flex-col gap-2 rounded-lg px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between cursor-pointer transition-colors hover:bg-muted/50",
                overdue && "bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/60",
              )}
              onClick={() => navigate("/recurring")}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{rule.name}</p>
                <p
                  className={cn(
                    "text-xs font-medium",
                    overdue
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-muted-foreground",
                  )}
                >
                  {upcomingDueLabel(rule)}
                </p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                <span className="font-semibold tabular-nums">
                  {formatMoney(rule.amount, rule.currency)}
                </span>
                <div className="flex items-center gap-1">
                  <RecordNowButton rule={rule} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      void skipOccurrence.mutateAsync(rule.id).catch(() => {
                        // Skipping is best-effort; the next poll refreshes the strip.
                      })
                    }}
                    disabled={skipOccurrence.isPending}
                  >
                    Skip
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
