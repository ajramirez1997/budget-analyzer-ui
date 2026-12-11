import { useState } from "react"
import {
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { DateField } from "@/components/ui/date-field"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CategoryIcon } from "@/components/shared/category-icon"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { IconButtonWithTooltip } from "@/components/shared/icon-button-with-tooltip"
import { RecordNowButton } from "@/features/recurring/components/record-now-button"
import { useBudgets } from "@/features/budgets/hooks/use-budgets"
import { useCategories } from "@/features/budgets/hooks/use-categories"
import {
  useCreateRecurringRule,
  useDeleteRecurringRule,
  usePauseRecurringRule,
  useResumeRecurringRule,
  useRecurringRules,
  useRunRecurringNow,
  useSkipRecurringOccurrence,
  useUpcomingRecurring,
  useUpdateRecurringRule,
} from "@/features/recurring/hooks/use-recurring"
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  cadenceLabel,
  dueLabel,
  isOverdue,
} from "@/features/recurring/lib/recurring-format"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import { formatCalendarDate, formatMoney, getLocalDateString } from "@/lib/format"
import { PAYMENT_METHODS } from "@/lib/payment-methods"
import { cn } from "@/lib/utils"
import type {
  RecurringCadence,
  RecurringRule,
  RecurringUpdateRequest,
} from "@/features/recurring/types/recurring-types"

/** Blank create-form state with the most common cadence defaults. */
function emptyFormState(budgetId: string, categoryId: string) {
  return {
    name: "",
    amount: "",
    merchant_name: "",
    payment_method: "Other",
    budget_id: budgetId,
    budget_category_id: categoryId,
    cadence: "monthly" as RecurringCadence,
    weekday: "0",
    day_of_month: "1",
    yearly_month: "1",
    yearly_day: "1",
    start_date: getLocalDateString(),
  }
}

/** Form state seeded from an existing rule when editing. */
function formStateFromRule(rule: RecurringRule) {
  return {
    name: rule.name,
    amount: rule.amount,
    merchant_name: rule.merchant_name ?? "",
    payment_method: rule.payment_method,
    budget_id: rule.budget?.id ?? "",
    budget_category_id: rule.category?.id ?? "",
    cadence: rule.cadence,
    weekday: String(rule.weekday ?? 0),
    day_of_month: String(rule.day_of_month ?? 1),
    yearly_month: String(rule.yearly_month ?? 1),
    yearly_day: String(rule.yearly_day ?? 1),
    start_date: rule.next_run_at,
  }
}

/**
 * Builds the API body for the rule's cadence. Only the cadence's own
 * scheduling params are sent — the API rejects (422) params belonging to
 * other cadences. The merchant is sent trimmed (the API treats empty as
 * "no merchant") and the payment method always, since both are overwritten
 * on every update.
 */
function buildRequest(form: ReturnType<typeof emptyFormState>): RecurringUpdateRequest {
  const base = {
    name: form.name,
    amount: form.amount,
    merchant_name: form.merchant_name.trim(),
    payment_method: form.payment_method,
    budget_id: form.budget_id,
    budget_category_id: form.budget_category_id,
    cadence: form.cadence,
  }

  if (form.cadence === "weekly") {
    return { ...base, weekday: Number(form.weekday) }
  }

  if (form.cadence === "monthly") {
    return { ...base, day_of_month: Number(form.day_of_month) }
  }

  return {
    ...base,
    yearly_month: Number(form.yearly_month),
    yearly_day: Number(form.yearly_day),
  }
}

/**
 * Lists every recurring expense rule with its schedule, the rules due soon or
 * overdue at the top, and create/edit, pause/resume, skip, run-now, and
 * delete actions.
 */
export function RecurringPage() {
  const csrfToken = useCsrfToken()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringRule | null>(null)
  const [form, setForm] = useState(() => emptyFormState("", ""))
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const { data: rules, isLoading, error } = useRecurringRules()
  const { data: upcomingData } = useUpcomingRecurring()
  const { data: budgets } = useBudgets()
  const { data: categories } = useCategories()

  const createRule = useCreateRecurringRule(csrfToken)
  const updateRule = useUpdateRecurringRule(csrfToken)
  const deleteRule = useDeleteRecurringRule(csrfToken)
  const pauseRule = usePauseRecurringRule(csrfToken)
  const resumeRule = useResumeRecurringRule(csrfToken)
  const skipOccurrence = useSkipRecurringOccurrence(csrfToken)
  const runNow = useRunRecurringNow(csrfToken)

  // Only active budgets and categories can back a new rule; archived ones
  // would be rejected by the API.
  const activeBudgets = (budgets ?? []).filter((budget) => budget.archived_at === null)
  const activeCategories = (categories ?? []).filter((category) => category.is_active)

  // The due-soon feed: overdue rules appended after the upcoming ones.
  const dueSoon = upcomingData ? upcomingData.upcoming.concat(upcomingData.overdue) : []

  // The first failed row action, rendered as an inline alert above the list.
  // "Record now" reports its own success/error inline on the row instead.
  const actionError = [deleteRule, pauseRule, resumeRule, skipOccurrence].find(
    (mutation) => mutation.isError,
  )?.error

  // Opens the dialog in create mode, defaulting to the first active budget
  // and category so the form is valid without extra clicks.
  const openCreate = () => {
    setEditing(null)
    setForm(emptyFormState(activeBudgets[0]?.id ?? "", activeCategories[0]?.id ?? ""))
    setFormError("")
    setFieldErrors({})
  }

  // Opens the dialog pre-filled with the rule's current values.
  const openEdit = (rule: RecurringRule) => {
    setEditing(rule)
    setForm(formStateFromRule(rule))
    setFormError("")
    setFieldErrors({})
    setOpen(true)
  }

  // Persists the dialog as an update or create; API field errors map back
  // onto the matching inputs.
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError("")
    setFieldErrors({})

    try {
      if (editing) {
        await updateRule.mutateAsync({ id: editing.id, data: buildRequest(form) })
      } else {
        await createRule.mutateAsync({ ...buildRequest(form), start_date: form.start_date })
      }

      setOpen(false)
    } catch (submissionError) {
      if (submissionError instanceof ApiError) {
        setFieldErrors(submissionError.fieldErrors)

        if (Object.keys(submissionError.fieldErrors).length > 0) {
          setFormError("Please fix the highlighted fields and try again.")

          return
        }
      }

      setFormError(
        submissionError instanceof Error ? submissionError.message : "Unable to save the rule.",
      )
    }
  }

  // Row actions; mutation errors render in the alert above the list.
  const remove = (rule: RecurringRule) => {
    void deleteRule.mutateAsync(rule.id).catch(() => {
      // The mutation error is rendered above the list.
    })
  }

  const togglePause = (rule: RecurringRule) => {
    const mutation = rule.is_active ? pauseRule : resumeRule

    void mutation.mutateAsync(rule.id).catch(() => {
      // The mutation error is rendered above the list.
    })
  }

  const skip = (rule: RecurringRule) => {
    void skipOccurrence.mutateAsync(rule.id).catch(() => {
      // The mutation error is rendered above the list.
    })
  }

  const runNowFor = (rule: RecurringRule) => {
    void runNow.mutateAsync(rule.id).catch(() => {
      // The mutation error is rendered above the list.
    })
  }

  const errorFor = (field: string) => fieldErrors[field]?.[0]
  const saving = createRule.isPending || updateRule.isPending

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:gap-8 md:p-8">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-3 p-4 text-center md:p-8">
        <p className="font-medium">Unable to load your recurring rules</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:gap-8 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Automate your expenses
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Recurring</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              New rule
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit rule" : "New rule"}</DialogTitle>
              <DialogDescription>
                Repeat an expense on a weekly, monthly, or yearly schedule.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="recurring-name">Name</Label>
                <Input
                  id="recurring-name"
                  required
                  maxLength={255}
                  placeholder="e.g. Internet bill"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  aria-invalid={Boolean(errorFor("name"))}
                />
                {errorFor("name") && (
                  <p className="text-sm text-red-600">{errorFor("name")}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="recurring-amount">Amount</Label>
                  <Input
                    id="recurring-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(event) => setForm({ ...form, amount: event.target.value })}
                    aria-invalid={Boolean(errorFor("amount"))}
                  />
                  {errorFor("amount") && (
                    <p className="text-sm text-red-600">{errorFor("amount")}</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="recurring-budget">Budget</Label>
                  <Select
                    value={form.budget_id}
                    onValueChange={(value) => setForm({ ...form, budget_id: value })}
                  >
                    <SelectTrigger id="recurring-budget" className="w-full">
                      <SelectValue placeholder="Select a budget" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeBudgets.map((budget) => (
                        <SelectItem key={budget.id} value={budget.id}>
                          {budget.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("budget_id") && (
                    <p className="text-sm text-red-600">{errorFor("budget_id")}</p>
                  )}
                  {activeBudgets.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Create a budget on the dashboard first.
                    </p>
                  )}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="recurring-category">Category</Label>
                <Select
                  value={form.budget_category_id}
                  onValueChange={(value) =>
                    setForm({ ...form, budget_category_id: value })
                  }
                >
                  <SelectTrigger id="recurring-category" className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <span className="flex items-center gap-2">
                          <CategoryIcon name={category.icon} className="size-4" />
                          {category.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errorFor("budget_category_id") && (
                  <p className="text-sm text-red-600">{errorFor("budget_category_id")}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="recurring-merchant">Merchant</Label>
                  <Input
                    id="recurring-merchant"
                    maxLength={255}
                    placeholder="Optional — where you pay this"
                    value={form.merchant_name}
                    onChange={(event) =>
                      setForm({ ...form, merchant_name: event.target.value })
                    }
                    aria-invalid={Boolean(errorFor("merchant_name"))}
                  />
                  {errorFor("merchant_name") && (
                    <p className="text-sm text-red-600">{errorFor("merchant_name")}</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="recurring-payment-method">Payment method</Label>
                  <Select
                    value={form.payment_method}
                    onValueChange={(value) =>
                      setForm({ ...form, payment_method: value })
                    }
                  >
                    <SelectTrigger id="recurring-payment-method" className="w-full">
                      <SelectValue placeholder="Select a payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("payment_method") && (
                    <p className="text-sm text-red-600">{errorFor("payment_method")}</p>
                  )}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="recurring-cadence">Repeats</Label>
                <Select
                  value={form.cadence}
                  onValueChange={(value) =>
                    setForm({ ...form, cadence: value as RecurringCadence })
                  }
                >
                  <SelectTrigger id="recurring-cadence" className="w-full">
                    <SelectValue placeholder="Select a schedule" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
                {errorFor("cadence") && (
                  <p className="text-sm text-red-600">{errorFor("cadence")}</p>
                )}
              </div>
              {form.cadence === "weekly" && (
                <div className="grid gap-2">
                  <Label htmlFor="recurring-weekday">Day of week</Label>
                  <Select
                    value={form.weekday}
                    onValueChange={(value) => setForm({ ...form, weekday: value })}
                  >
                    <SelectTrigger id="recurring-weekday" className="w-full">
                      <SelectValue placeholder="Select a day" />
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAY_NAMES.map((name, index) => (
                        <SelectItem key={name} value={String(index)}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("weekday") && (
                    <p className="text-sm text-red-600">{errorFor("weekday")}</p>
                  )}
                </div>
              )}
              {form.cadence === "monthly" && (
                <div className="grid gap-2">
                  <Label htmlFor="recurring-day-of-month">Day of month</Label>
                  <Input
                    id="recurring-day-of-month"
                    type="number"
                    min="1"
                    max="31"
                    step="1"
                    value={form.day_of_month}
                    onChange={(event) =>
                      setForm({ ...form, day_of_month: event.target.value })
                    }
                    aria-invalid={Boolean(errorFor("day_of_month"))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Months without this day run on their last day instead.
                  </p>
                  {errorFor("day_of_month") && (
                    <p className="text-sm text-red-600">{errorFor("day_of_month")}</p>
                  )}
                </div>
              )}
              {form.cadence === "yearly" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="recurring-yearly-month">Month</Label>
                    <Select
                      value={form.yearly_month}
                      onValueChange={(value) =>
                        setForm({ ...form, yearly_month: value })
                      }
                    >
                      <SelectTrigger id="recurring-yearly-month" className="w-full">
                        <SelectValue placeholder="Select a month" />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_NAMES.map((name, index) => (
                          <SelectItem key={name} value={String(index + 1)}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errorFor("yearly_month") && (
                      <p className="text-sm text-red-600">{errorFor("yearly_month")}</p>
                    )}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="recurring-yearly-day">Day</Label>
                    <Input
                      id="recurring-yearly-day"
                      type="number"
                      min="1"
                      max="31"
                      step="1"
                      value={form.yearly_day}
                      onChange={(event) =>
                        setForm({ ...form, yearly_day: event.target.value })
                      }
                      aria-invalid={Boolean(errorFor("yearly_day"))}
                    />
                    {errorFor("yearly_day") && (
                      <p className="text-sm text-red-600">{errorFor("yearly_day")}</p>
                    )}
                  </div>
                </div>
              )}
              {!editing && (
                <div className="grid gap-2">
                  <Label htmlFor="recurring-start-date">Start date</Label>
                  <DateField
                    id="recurring-start-date"
                    value={form.start_date}
                    onChange={(event) =>
                      setForm({ ...form, start_date: event.target.value })
                    }
                    aria-invalid={Boolean(errorFor("start_date"))}
                  />
                  {errorFor("start_date") && (
                    <p className="text-sm text-red-600">{errorFor("start_date")}</p>
                  )}
                </div>
              )}
              {formError && (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}
              <DialogFooter>
                <Button type="submit" disabled={saving || activeBudgets.length === 0}>
                  {saving && (
                    <span
                      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                      aria-hidden="true"
                    />
                  )}
                  {editing ? "Save changes" : "Create rule"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-base">Upcoming</CardTitle>
          <CardDescription>
            Rules due within the next 5 days, plus anything overdue
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {dueSoon.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing is due in the next 5 days.
            </p>
          ) : (
            dueSoon.map((rule) => {
              const overdue = isOverdue(rule)

              return (
                <div
                  key={rule.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        overdue ? "bg-amber-100 dark:bg-amber-950/60" : "bg-muted",
                      )}
                      style={{ color: rule.category?.color }}
                    >
                      <CategoryIcon name={rule.category?.icon ?? "tag"} className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{rule.name}</p>
                      <p
                        className={cn(
                          "text-xs font-medium",
                          overdue
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-muted-foreground",
                        )}
                      >
                        {dueLabel(rule)} · {formatCalendarDate(rule.next_run_at)}
                      </p>
                    </div>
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
                        onClick={() => skip(rule)}
                        disabled={skipOccurrence.isPending}
                      >
                        <SkipForward aria-hidden="true" />
                        Skip
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-base">All rules</CardTitle>
          <CardDescription>Every recurring expense you have set up</CardDescription>
        </CardHeader>
        {actionError && (
          <p role="alert" className="px-6 text-sm text-destructive">
            {actionError instanceof Error
              ? actionError.message
              : "Unable to update the rule."}
          </p>
        )}
        <CardContent className="divide-y divide-border">
          {rules && rules.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Repeat className="size-5" aria-hidden="true" />
              </span>
              <div className="grid gap-1">
                <p className="font-medium">No recurring rules yet</p>
                <p className="text-sm text-muted-foreground">
                  Create a rule to record repeating expenses like rent or
                  subscriptions automatically.
                </p>
              </div>
            </div>
          )}
          {rules?.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted"
                  style={{ color: rule.category?.color }}
                >
                  <CategoryIcon name={rule.category?.icon ?? "tag"} className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{rule.name}</p>
                    {rule.needs_attention ? (
                      <Badge variant="warning">Needs attention</Badge>
                    ) : rule.is_active ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="secondary">Paused</Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {cadenceLabel(rule)} · {rule.budget?.name ?? "No budget"} · next{" "}
                    {formatCalendarDate(rule.next_run_at)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <span className="font-semibold tabular-nums">
                    {formatMoney(rule.amount, rule.currency)}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <IconButtonWithTooltip
                      label="Edit rule"
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(rule)}
                    >
                      <Pencil aria-hidden="true" />
                    </IconButtonWithTooltip>
                    <IconButtonWithTooltip
                      label={rule.is_active ? "Pause — stops automatic posting" : "Resume — posts expenses again"}
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => togglePause(rule)}
                      disabled={pauseRule.isPending || resumeRule.isPending}
                    >
                      {rule.is_active ? (
                        <Pause aria-hidden="true" />
                      ) : (
                        <Play aria-hidden="true" />
                      )}
                    </IconButtonWithTooltip>
                    <IconButtonWithTooltip
                      label="Skip next occurrence"
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => skip(rule)}
                      disabled={skipOccurrence.isPending}
                    >
                      <SkipForward aria-hidden="true" />
                    </IconButtonWithTooltip>
                    <IconButtonWithTooltip
                      label="Record now"
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => runNowFor(rule)}
                      disabled={runNow.isPending}
                    >
                      {runNow.isPending && runNow.variables === rule.id ? (
                        <span
                          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                          aria-hidden="true"
                        />
                      ) : (
                        <Zap aria-hidden="true" />
                      )}
                    </IconButtonWithTooltip>
                    <ConfirmDialog
                      trigger={
                        <IconButtonWithTooltip
                          label="Delete rule"
                          variant="ghost"
                          className="text-muted-foreground hover:text-destructive"
                          disabled={deleteRule.isPending}
                        >
                          <Trash2 aria-hidden="true" />
                        </IconButtonWithTooltip>
                      }
                      icon={<Trash2 className="size-5" aria-hidden="true" />}
                      title={`Delete "${rule.name}"?`}
                      description="The rule and its schedule are removed. Expenses already recorded stay in your history."
                      confirmLabel="Delete"
                      onConfirm={() => remove(rule)}
                      loading={deleteRule.isPending}
                    />
                  </div>
                </div>
                {/* Inline result of this row's "Record now": the posted expense
                    refreshes the lists via the mutation's cache invalidation. */}
                {runNow.isSuccess && runNow.variables === rule.id && (
                  <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    Expense recorded.
                  </p>
                )}
                {runNow.isError && runNow.variables === rule.id && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {runNow.error.message}
                  </p>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
