import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatMoney } from "@/lib/format"

/** One bucket of recorded spending as delivered by the dashboard API. */
export type MonthlySpendingPoint = {
  period: string
  total: string
}

/**
 * Formats a chart period key: `YYYY-MM` renders as "Dec 2026" and
 * `YYYY-MM-DD` as "Dec 10".
 */
const formatPeriodLabel = (period: string) => {
  const monthMatch = period.match(/^(\d{4})-(\d{2})$/)
  if (monthMatch) {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(
      new Date(Date.UTC(Number(monthMatch[1]), Number(monthMatch[2]) - 1, 1)),
    )
  }

  const dayMatch = period.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (dayMatch) {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(
      new Date(
        Date.UTC(Number(dayMatch[1]), Number(dayMatch[2]) - 1, Number(dayMatch[3])),
      ),
    )
  }

  return period
}

/** Shared tooltip formatting: money in the budget's currency. */
const moneyFormatter =
  (currency: string) =>
  (value: unknown): string =>
    formatMoney(String(value), currency)

/**
 * The budget's spending trajectory: recorded totals per month as an area
 * chart. Mobile-first â€” compact height, short month ticks, and a slim axis
 * that widens on larger screens.
 */
export function MonthlySpendingChart({
  data,
  currency,
}: {
  data: MonthlySpendingPoint[]
  currency: string
}) {
  const points = data.map((point) => ({
    ...point,
    value: Number(point.total),
  }))

  return (
    <div className="h-56 w-full sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="spending-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="period"
            tickFormatter={formatPeriodLabel}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            minTickGap={16}
          />
          <YAxis
            width={80}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatMoney(value, currency)}
          />
          <Tooltip
            formatter={moneyFormatter(currency)}
            labelFormatter={(label) => formatPeriodLabel(String(label))}
            contentStyle={{
              borderRadius: "0.5rem",
              border: "1px solid var(--border)",
              background: "var(--card)",
              color: "var(--card-foreground)",
              fontSize: "0.8125rem",
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#spending-fill)"
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

