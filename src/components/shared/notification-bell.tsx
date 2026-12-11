import { Link, useNavigate } from "react-router-dom"
import { Bell, Check, SkipForward, Repeat } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconButtonWithTooltip } from "@/components/shared/icon-button-with-tooltip"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { useRunRecurringNow, useSkipRecurringOccurrence, useUpcomingRecurring } from "@/features/recurring/hooks/use-recurring"
import { isOverdue, upcomingDueLabel } from "@/features/recurring/lib/recurring-format"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useState } from "react"

/**
 * Header notification bell fed by the recurring upcomings feed (`GET /recurring/upcoming`).
 * Polls every 30 seconds. Shows a badge with the count of due/overdue rules and a dropdown
 * listing each one with "Record now" and "Skip" actions.
 */
export function NotificationBell() {
  const csrfToken = useCsrfToken()
  const navigate = useNavigate()
  const { data, isLoading } = useUpcomingRecurring(true)
  const runNow = useRunRecurringNow(csrfToken)
  const skipOccurrence = useSkipRecurringOccurrence(csrfToken)
  const [feedback, setFeedback] = useState<{ id: string; ok: boolean; message: string } | null>(null)

  const dueRules = data ? data.upcoming.concat(data.overdue) : []
  const count = dueRules.length
  const badgeLabel =
    count === 1
      ? "1 recurring expense is due soon"
      : `${count} recurring expenses are due soon`

  const handleRecordNow = (ruleId: string) => {
    setFeedback(null)
    runNow.mutate(ruleId, {
      onSuccess: () => setFeedback({ id: ruleId, ok: true, message: "Expense recorded." }),
      onError: (error) => setFeedback({ id: ruleId, ok: false, message: error.message }),
    })
  }

  const handleSkip = (ruleId: string) => {
    setFeedback(null)
    skipOccurrence.mutate(ruleId, {
      onSuccess: () => setFeedback({ id: ruleId, ok: true, message: "Occurrence skipped." }),
      onError: (error) => setFeedback({ id: ruleId, ok: false, message: error.message }),
    })
  }

  const handleViewAll = () => {
    navigate("/recurring")
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButtonWithTooltip
          label={count > 0 ? badgeLabel : "Notifications"}
          variant="outline"
          className="relative size-9"
        >
          <Bell aria-hidden="true" />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </IconButtonWithTooltip>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
              Loading…
            </span>
          ) : (
            "Recurring due soon"
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {count === 0 && !isLoading ? (
          <p className="px-2.5 py-4 text-center text-sm text-muted-foreground">
            Nothing is due in the next 5 days.
          </p>
        ) : (
          dueRules.map((rule) => {
            const overdue = isOverdue(rule)
            const isPending = runNow.isPending && runNow.variables === rule.id
            const isSkipping = skipOccurrence.isPending && skipOccurrence.variables === rule.id
            const showFeedback = feedback?.id === rule.id

            return (
              <div
                key={rule.id}
                className={cn(
                  "flex flex-col gap-2 rounded-lg px-2.5 py-2",
                  overdue && "bg-amber-50 dark:bg-amber-950/40",
                )}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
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
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatMoney(rule.amount, rule.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleRecordNow(rule.id)}
                    disabled={isPending || isSkipping}
                  >
                    {isPending && (
                      <span
                        className="mr-1 size-3 animate-spin rounded-full border-2 border-current border-r-transparent"
                        aria-hidden="true"
                      />
                    )}
                    <Check className="mr-1 h-3 w-3" aria-hidden="true" />
                    Record now
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSkip(rule.id)}
                    disabled={isPending || isSkipping}
                  >
                    {isSkipping && (
                      <span
                        className="mr-1 size-3 animate-spin rounded-full border-2 border-current border-r-transparent"
                        aria-hidden="true"
                      />
                    )}
                    <SkipForward className="mr-1 h-3 w-3" aria-hidden="true" />
                    Skip
                  </Button>
                </div>
                {showFeedback && feedback && (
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
          })
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild onSelect={handleViewAll}>
          <Link to="/recurring" onClick={handleViewAll}>
            <Repeat className="mr-2 h-4 w-4" aria-hidden="true" />
            View all
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}