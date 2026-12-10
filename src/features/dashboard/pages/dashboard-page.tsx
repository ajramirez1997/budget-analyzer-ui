import { lazy, Suspense, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  Calculator,
  Pencil,
  Plus,
  ReceiptText,
  Wallet,
  WalletCards,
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
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  useCreateBudget,
  useDashboard,
  useUpdateBudget,
} from "@/features/budgets/hooks/use-budgets"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import { formatCalendarDate, formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import { CURRENCIES } from "@/lib/currency"
import { CategoryIcon } from "@/components/shared/category-icon"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import type {
  Budget,
  DashboardRange,
} from "@/features/budgets/types/budget-types"

// The chart library is heavy, so the trend graph loads in its own chunk after
// the dashboard's first paint instead of weighing down the main bundle.
const MonthlySpendingChart = lazy(() =>
  import("@/features/dashboard/components/spending-charts").then((module) => ({
    default: module.MonthlySpendingChart,
  })),
)

type BudgetFormState = {
  name: string
  spending_limit: string
  currency: string
}

/**
 * Renders the overview for the selected budget: summary cards, utilization
 * progress, per-category expense breakdown, and recent transactions. Without
 * any budget it still renders with zeroed summary figures and offers
 * "Set up budget".
 */
export function DashboardPage() {
  const csrfToken = useCsrfToken()
  // `undefined` lets the API pick the newest budget until a budget is chosen
  // here or created; the id doubles as the dashboard query key. The chart
  // range scopes the trend graph and category breakdown together.
  const [budgetId, setBudgetId] = useState<string | undefined>(undefined)
  const [range, setRange] = useState<DashboardRange>("year")
  const [budgetOpen, setBudgetOpen] = useState(false)
  // Bumped to remount (and retry) the lazily loaded charts after a load error.
  const [chartRetryKey, setChartRetryKey] = useState(0)
  // The dialog serves both "new budget" and "edit budget"; the mode decides
  // whether saving creates a budget or patches the loaded one.
  const [budgetDialogMode, setBudgetDialogMode] = useState<"create" | "edit">("create")
  const [budgetForm, setBudgetForm] = useState<BudgetFormState>({
    name: "",
    spending_limit: "",
    currency: "PHP",
  })
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const { data, isLoading, error } = useDashboard(budgetId, range)
  const createBudget = useCreateBudget(csrfToken)
  const updateBudget = useUpdateBudget(csrfToken)

  const budget: Budget | null = data?.budget ?? null
  const summary = data?.summary ?? {
    spending_limit: "0.00",
    total_expenses: "0.00",
    remaining_budget: "0.00",
    average_expense: "0.00",
    utilization: 0,
    status: "normal" as const,
  }
  const categoryBreakdown = data?.category_breakdown ?? []
  const monthlySpending = data?.monthly_spending ?? []
  const recentTransactions = data?.recent_transactions ?? []
  const availableBudgets = data?.available_budgets ?? []
  const currency = budget?.currency ?? "PHP"

  const statusClass =
    summary.status === "exceeded"
      ? "bg-red-500"
      : summary.status === "warning"
        ? "bg-amber-500"
        : "bg-emerald-500"

  // Resets the dialog form each time it opens: blank for a new budget, the
  // current budget's values when editing, so editing starts from saved state.
  const openBudgetDialog = (mode: "create" | "edit") => {
    setBudgetDialogMode(mode)
    setFormError("")
    setFieldErrors({})
    setBudgetForm(
      mode === "edit" && budget
        ? {
            name: budget.name,
            spending_limit: budget.spending_limit,
            currency: budget.currency,
          }
        : { name: "", spending_limit: "", currency: "PHP" },
    )
    setBudgetOpen(true)
  }

  // Saves the budget via update in edit mode or create in create mode, and
  // switches the dashboard to the budget it just saved; API field errors are
  // mapped back onto the form inputs.
  const submitBudget = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError("")
    setFieldErrors({})

    try {
      if (budgetDialogMode === "edit" && budget) {
        await updateBudget.mutateAsync({
          id: budget.id,
          data: {
            name: budgetForm.name,
            spending_limit: budgetForm.spending_limit,
            currency: budgetForm.currency,
          },
        })
      } else {
        const created = await createBudget.mutateAsync({
          name: budgetForm.name,
          spending_limit: budgetForm.spending_limit,
          currency: budgetForm.currency,
        })

        setBudgetId(created.id)
      }

      setBudgetOpen(false)
    } catch (submissionError) {
      if (submissionError instanceof ApiError) {
        setFieldErrors(submissionError.fieldErrors)

        const budgetError =
          submissionError.fieldErrors.name?.[0] ??
          submissionError.fieldErrors.currency?.[0] ??
          submissionError.fieldErrors.spending_limit?.[0]

        if (budgetError) {
          setFormError(budgetError)

          return
        }
      }

      setFormError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to save the budget.",
      )
    }
  }

  // Skeleton layout shown while the dashboard aggregate loads.
  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:gap-8 md:p-8">
        <div className="animate-pulse rounded-lg bg-muted h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, index) => (
            <Card key={index} className="gap-4 py-5">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div className="grid gap-2">
                  <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                  <div className="h-7 w-32 animate-pulse rounded bg-muted" />
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
        <div className="h-56 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 p-4 text-center md:p-8">
        <p className="font-medium">Unable to load your dashboard</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:gap-8 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Your finances at a glance
          </p>
          <h1 className="mt-1 truncate text-3xl font-semibold tracking-tight">
            {budget?.name ?? "Dashboard"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {availableBudgets.length > 0 && (
            <Select
              value={budgetId ?? budget?.id ?? ""}
              onValueChange={setBudgetId}
              disabled={availableBudgets.length < 2}
            >
              <SelectTrigger className="w-40" aria-label="Select budget">
                <SelectValue placeholder="Select budget" />
              </SelectTrigger>
              <SelectContent>
                {availableBudgets.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {budget && (
            <Button variant="outline" onClick={() => openBudgetDialog("edit")}>
              <Pencil aria-hidden="true" />
              Edit budget
            </Button>
          )}
          <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
            <Button onClick={() => openBudgetDialog("create")}>
              <Plus aria-hidden="true" />
              {budget ? "New budget" : "Set up budget"}
            </Button>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {budgetDialogMode === "edit" ? "Edit budget" : "New budget"}
                </DialogTitle>
                <DialogDescription>
                  Set the spending limit for this budget.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submitBudget} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="budget-name">Name</Label>
                  <Input
                    id="budget-name"
                    required
                    maxLength={100}
                    placeholder="e.g. Monthly budget"
                    value={budgetForm.name}
                    onChange={(event) =>
                      setBudgetForm({ ...budgetForm, name: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.name)}
                  />
                  {fieldErrors.name?.[0] && (
                    <p className="text-sm text-red-600">{fieldErrors.name[0]}</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="spending_limit">Spending budget</Label>
                  <Input
                    id="spending_limit"
                    type="number"
                    min="0"
                    step="0.01"
                    value={budgetForm.spending_limit}
                    onChange={(event) =>
                      setBudgetForm({
                        ...budgetForm,
                        spending_limit: event.target.value,
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={budgetForm.currency}
                    onValueChange={(value) =>
                      setBudgetForm({ ...budgetForm, currency: value })
                    }
                  >
                    <SelectTrigger id="currency" className="w-full">
                      <SelectValue placeholder="Select a currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((option) => (
                        <SelectItem key={option.code} value={option.code}>
                          {option.code} â€” {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {formError && (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                )}
                <DialogFooter>
                  <Button
                    type="submit"
                    disabled={createBudget.isPending || updateBudget.isPending}
                  >
                    {(createBudget.isPending || updateBudget.isPending) && (
                      <span
                        className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                        aria-hidden="true"
                      />
                    )}
                    {budgetDialogMode === "edit" ? "Save changes" : "Create budget"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Spending budget",
            value: summary.spending_limit,
            icon: Wallet,
          },
          {
            label: "Total expenses",
            value: summary.total_expenses,
            icon: ReceiptText,
          },
          {
            label: "Remaining budget",
            value: summary.remaining_budget,
            icon: WalletCards,
          },
          {
            label: "Average expense",
            value: summary.average_expense,
            icon: Calculator,
          },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="gap-4 py-5">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div className="grid gap-2">
                <CardDescription>{label}</CardDescription>
                <p
                  className={`text-2xl font-semibold tracking-tight ${label === "Total expenses" ? "text-rose-600 dark:text-rose-400" : label === "Remaining budget" ? (Number(value) < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-300") : "text-foreground"}`}
                >
                  {formatMoney(value, currency)}
                </p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </CardHeader>
          </Card>
        ))}
      </div>

      {/* Monthly spending trajectory, placed above the recent activity list. */}
      <Card className="gap-5">
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1.5">
            <CardTitle className="text-base">Spending trend</CardTitle>
            <CardDescription>
              Recorded expenses in this budget for {rangeLabel(range)}
            </CardDescription>
          </div>
          <RangeTabs value={range} onChange={setRange} />
        </CardHeader>
        <CardContent className="gap-4">
          {monthlySpending.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No expenses recorded for this budget yet.
            </div>
          ) : (
            <ErrorBoundary
              key={`trend-${chartRetryKey}`}
              fallback={
                <ChartLoadError onRetry={() => setChartRetryKey((key) => key + 1)} />
              }
            >
              <Suspense
                fallback={
                  <div className="h-56 w-full animate-pulse rounded-lg bg-muted sm:h-64" />
                }
              >
                <MonthlySpendingChart data={monthlySpending} currency={currency} />
              </Suspense>
            </ErrorBoundary>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-5">
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1.5">
              <CardTitle className="text-base">Expense breakdown</CardTitle>
              <CardDescription>
                Categories used {rangeLabel(range).toLowerCase()}
              </CardDescription>
            </div>
            <RangeTabs value={range} onChange={setRange} />
          </CardHeader>
          <CardContent className="gap-4">
            {categoryBreakdown.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                No expenses recorded for this budget.
              </div>
            ) : (
              categoryBreakdown.map((item) => (
                <div key={item.id} className="grid gap-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted"
                        style={{ color: item.color }}
                      >
                        <CategoryIcon name={item.icon} className="size-4" />
                      </span>
                      <span className="truncate">{item.name}</span>
                    </div>
                    <span className="shrink-0 font-medium">
                      {formatMoney(item.total, currency)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Number(summary.total_expenses) > 0 ? Math.min((Number(item.total) / Number(summary.total_expenses)) * 100, 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card className="gap-5">
          <CardHeader>
            <CardTitle className="text-base">Budget utilization</CardTitle>
            <CardDescription>
              {summary.utilization}% of the spending budget used
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-4">
            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Budget utilization"
              aria-valuenow={Math.min(summary.utilization, 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full ${statusClass}`}
                style={{
                  width: `${Math.min(summary.utilization, 100)}%`,
                }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
              <span>Spent {formatMoney(summary.total_expenses, currency)}</span>
              <span>
                Remaining {formatMoney(summary.remaining_budget, currency)}
              </span>
            </div>
            <p
              className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${summary.status === "exceeded" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300" : summary.status === "warning" ? "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"}`}
            >
              {summary.status === "exceeded"
                ? "Over budget"
                : summary.status === "warning"
                  ? "Approaching limit"
                  : "On track"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-5">
        <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1.5">
            <CardTitle className="text-base">Recent transactions</CardTitle>
            <CardDescription>Latest expenses for this budget</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/transactions">
              View history <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <div>
                <p className="font-medium">No transactions yet</p>
                <p className="text-sm text-muted-foreground">
                  Add an expense to start tracking this budget.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y">
              {recentTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {transaction.merchant_name || transaction.description}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {transaction.category?.name} Â·{" "}
                      {formatCalendarDate(transaction.transaction_date)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                    -{formatMoney(transaction.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** Human label for a chart window, used in card descriptions. */
const rangeLabel = (range: DashboardRange) =>
  range === "year" ? "This year" : range === "6m" ? "Last 6 months" : "This week"

/** Segmented control for the chart window, shared by both dashboard charts. */
function RangeTabs({
  value,
  onChange,
}: {
  value: DashboardRange
  onChange: (range: DashboardRange) => void
}) {
  const options: { value: DashboardRange; label: string }[] = [
    { value: "year", label: "Year" },
    { value: "6m", label: "6 months" },
    { value: "week", label: "Week" },
  ]

  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** Shown when the lazily loaded chart chunk fails to fetch (e.g. a stale tab after a dev-server restart). */
function ChartLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-8 text-center">
      <p className="text-sm text-muted-foreground">
        Couldn't load the chart. Check your connection and try again.
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
