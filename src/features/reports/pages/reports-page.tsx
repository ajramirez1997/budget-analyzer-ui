import { useMemo, useState } from "react"
import { Download } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DateField } from "@/components/ui/date-field"
import { Label } from "@/components/ui/label"
import { useBudgets } from "@/features/budgets/hooks/use-budgets"
import {
  useTopMerchants,
  useSpendingReport,
} from "@/features/reports/hooks/use-reports"
import { exportTransactionsCsv } from "@/features/transactions/api/transaction-api"
import { formatMoney } from "@/lib/format"

/** One selectable period with its computed date range. */
interface PeriodOption {
  value: string
  label: string
  group: string
  from: string | null
  to: string | null
}

const pad = (value: number) => String(value).padStart(2, "0")
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const addDays = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}
/** Monday-based start of the week containing `date`. */
const startOfWeek = (date: Date) => {
  const copy = new Date(date)
  const daysFromMonday = (copy.getDay() + 6) % 7
  copy.setDate(copy.getDate() - daysFromMonday)
  return copy
}

const PERIOD_OPTIONS: PeriodOption[] = [
  { value: "date-range", label: "Date range", group: "Custom", from: null, to: null },
  { value: "this-week", label: "This week", group: "Weekly", from: null, to: null },
  { value: "last-week", label: "Last week", group: "Weekly", from: null, to: null },
  { value: "last-3-weeks", label: "Last 3 weeks", group: "Weekly", from: null, to: null },
  { value: "last-6-weeks", label: "Last 6 weeks", group: "Weekly", from: null, to: null },
  { value: "this-month", label: "This month", group: "Monthly", from: null, to: null },
  { value: "last-month", label: "Last month", group: "Monthly", from: null, to: null },
  { value: "last-3-months", label: "Last 3 months", group: "Monthly", from: null, to: null },
  { value: "last-6-months", label: "Last 6 months", group: "Monthly", from: null, to: null },
  { value: "this-year", label: "This year", group: "Yearly", from: null, to: null },
  { value: "last-year", label: "Last year", group: "Yearly", from: null, to: null },
  { value: "past-3-years", label: "Past 3 years", group: "Yearly", from: null, to: null },
  { value: "past-6-years", label: "Past 6 years", group: "Yearly", from: null, to: null },
  { value: "all", label: "All time", group: "All", from: null, to: null },
]

/** Computes the inclusive from/to range for one period preset. */
function computeRange(preset: string): { from: string; to: string } {
  const now = new Date()
  const endOf = (y: number, m: number) => new Date(y, m + 1, 0)

  switch (preset) {
    case "this-week": {
      const monday = startOfWeek(now)
      const sunday = addDays(monday, 6)
      return { from: iso(monday), to: iso(sunday) }
    }
    case "last-week": {
      const monday = addDays(startOfWeek(now), -7)
      return { from: iso(monday), to: iso(addDays(monday, 6)) }
    }
    case "last-3-weeks":
      return { from: iso(addDays(startOfWeek(now), -14)), to: iso(addDays(startOfWeek(now), 13)) }
    case "last-6-weeks":
      return { from: iso(addDays(startOfWeek(now), -35)), to: iso(addDays(startOfWeek(now), 41)) }
    case "this-month":
      return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) }
    case "last-month":
      return {
        from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        to: iso(endOf(now.getFullYear(), now.getMonth() - 1)),
      }
    case "last-3-months":
      return {
        from: iso(new Date(now.getFullYear(), now.getMonth() - 2, 1)),
        to: iso(now),
      }
    case "last-6-months":
      return {
        from: iso(new Date(now.getFullYear(), now.getMonth() - 5, 1)),
        to: iso(now),
      }
    case "this-year":
      return { from: `${now.getFullYear()}-01-01`, to: iso(now) }
    case "last-year":
      return {
        from: `${now.getFullYear() - 1}-01-01`,
        to: `${now.getFullYear() - 1}-12-31`,
      }
    case "past-3-years":
      return { from: `${now.getFullYear() - 2}-01-01`, to: iso(now) }
    case "past-6-years":
      return { from: `${now.getFullYear() - 5}-01-01`, to: iso(now) }
    case "all":
      return { from: "2000-01-01", to: iso(now) }
    default:
      return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) }
  }
}

/** Renders the period options grouped: custom range, weekly, monthly, yearly, all. */
function GroupedPeriodOptions() {
  const groups = ["Custom", "Weekly", "Monthly", "Yearly", "All"]
  return (
    <SelectContent>
      {groups.map((group) => (
        <SelectGroup key={group}>
          <SelectLabel>{group}</SelectLabel>
          {PERIOD_OPTIONS.filter((option) => option.group === group).map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      ))}
    </SelectContent>
  )
}

/**
 * Reports: month-over-month and daily spending per category and in total,
 * plus the top merchants — read-only aggregations over one budget.
 */
export function ReportsPage() {
  const { data: budgets, isLoading: budgetsLoading } = useBudgets()
  const activeBudgets = (budgets ?? []).filter((budget) => !budget.archived_at)
  const [budgetId, setBudgetId] = useState("")
  const [preset, setPreset] = useState("this-month")
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")

  const selectedBudgetId =
    activeBudgets.find((budget) => budget.id === budgetId)?.id ??
    activeBudgets[0]?.id ??
    ""

  const range = useMemo(() => {
    if (preset === "date-range") {
      return { from: customFrom, to: customTo }
    }
    return computeRange(preset)
  }, [preset, customFrom, customTo])

  const currency =
    activeBudgets.find((budget) => budget.id === selectedBudgetId)?.currency ?? "PHP"

  const { data: report, isLoading: reportLoading } = useSpendingReport(
    selectedBudgetId,
    range.from,
    range.to,
  )
  const { data: merchantsData, isLoading: merchantsLoading } = useTopMerchants(
    selectedBudgetId,
    range.from,
    range.to,
  )

  const chartData = useMemo(
    () =>
      (report?.buckets ?? []).map((bucket) => ({
        bucket,
        total: Number(report?.total_by_bucket[bucket] ?? 0),
      })),
    [report],
  )

  const exportCsv = async () => {
    const blob = await exportTransactionsCsv(range.from, range.to)
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download =
      range.from === range.to
        ? `transactions-${range.from}.csv`
        : `transactions-${range.from}-to-${range.to}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const isCustom = preset === "date-range"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            Where your money goes, day by day and month over month
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">Reports</h1>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => void exportCsv()}
          disabled={!selectedBudgetId}
        >
          <Download aria-hidden="true" />
          Export CSV
        </Button>
      </header>

      <Card className="gap-0 py-0">
        <CardContent className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
          <div className="grid gap-2">
            <label htmlFor="report-budget" className="text-sm font-medium">
              Budget
            </label>
            <Select value={selectedBudgetId} onValueChange={setBudgetId}>
              <SelectTrigger id="report-budget" className="w-full">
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
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="report-period" className="text-sm font-medium">
              Period
            </Label>
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger id="report-period" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <GroupedPeriodOptions />
            </Select>
          </div>
          {isCustom && (
            <div className="grid gap-4 sm:col-span-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="report-from" className="text-sm font-medium">
                  From
                </Label>
                <DateField
                  id="report-from"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="report-to" className="text-sm font-medium">
                  To
                </Label>
                <DateField
                  id="report-to"
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {budgetsLoading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />
      ) : activeBudgets.length === 0 ? (
        <Card className="gap-0 py-0">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Create a budget first — reports need expenses to analyze.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
              <CardTitle className="text-base">
                {report?.granularity === "daily" ? "Daily spending" : "Monthly spending"}
              </CardTitle>
              <CardDescription>
                {range.from} to {range.to}
                {report?.granularity === "daily" ? " · per day" : " · per month"}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              {reportLoading ? (
                <div className="h-64 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
              ) : (report?.buckets.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No expenses in this period yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                      <YAxis tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                      <Tooltip
                        formatter={(value) => [formatMoney(Number(value), currency), "Spent"]}
                      />
                      <Bar dataKey="total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
              <CardTitle className="text-base">Spending by category</CardTitle>
              <CardDescription>Per-category totals across the covered period</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {(report?.categories.length ?? 0) === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground sm:px-6">
                  No categorized expenses in this period yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-5 py-2.5 font-medium sm:px-6">Category</th>
                        {(report?.buckets ?? []).map((bucket) => (
                          <th key={bucket} className="px-3 py-2.5 text-right font-medium">
                            {bucket}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report?.categories.map((category) => (
                        <tr key={category.id}>
                          <td className="px-5 py-2.5 sm:px-6">
                            <span className="flex items-center gap-2">
                              <span
                                className="inline-block size-2.5 rounded-full"
                                style={{ backgroundColor: category.color }}
                                aria-hidden="true"
                              />
                              {category.name}
                            </span>
                          </td>
                          {report.buckets.map((bucket) => (
                            <td key={bucket} className="px-3 py-2.5 text-right tabular-nums">
                              {category.by_bucket[bucket]
                                ? formatMoney(category.by_bucket[bucket], currency)
                                : "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
              <CardTitle className="text-base">Top merchants</CardTitle>
              <CardDescription>Highest spending in the covered period</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {merchantsLoading ? (
                <div className="h-32 animate-pulse rounded-xl bg-muted m-5" aria-hidden="true" />
              ) : (merchantsData?.merchants.length ?? 0) === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground sm:px-6">
                  No merchant expenses recorded in this period yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {merchantsData?.merchants.map((merchant, index) => (
                    <li
                      key={merchant.merchant_name}
                      className="flex items-center gap-3 px-5 py-3 sm:px-6"
                    >
                      <span className="w-6 shrink-0 text-sm text-muted-foreground tabular-nums">
                        {index + 1}.
                      </span>
                      <div className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">{merchant.merchant_name}</span>
                        <span className="text-sm text-muted-foreground">
                          {merchant.transaction_count}{" "}
                          {merchant.transaction_count === 1 ? "transaction" : "transactions"} ·
                          last {merchant.last_date}
                        </span>
                      </div>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatMoney(merchant.total, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
