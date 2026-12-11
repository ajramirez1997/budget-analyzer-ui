import type { RecurringRule } from "@/features/recurring/types/recurring-types"

/** Weekday names indexed 0 = Monday .. 6 = Sunday, matching the API's `weekday` field. */
export const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const

/** Full month names, 1-based like the API's `yearly_month` (index 0 = January). */
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

/** Short month labels for compact cadence text, 1-based like `yearly_month`. */
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

/**
 * Parses a `YYYY-MM-DD` string into a local `Date` built from its components,
 * so timezone offsets cannot shift the day. Returns `null` when malformed.
 */
export function parseLocalDate(value: string): Date | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

/** Whole days from today (local) until the given date; negative when it is past. */
export function daysUntil(value: string): number {
  const date = parseLocalDate(value)

  if (!date) {
    return 0
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  return Math.round((date.getTime() - today.getTime()) / 86_400_000)
}

/** True when the rule's next run date is before today. */
export function isOverdue(rule: RecurringRule): boolean {
  return daysUntil(rule.next_run_at) < 0
}

/** Countdown for the recurring page: "in 3 days", "in 1 day", "due today", or "overdue". */
export function dueLabel(rule: RecurringRule): string {
  const days = daysUntil(rule.next_run_at)

  if (days < 0) {
    return "overdue"
  }

  if (days === 0) {
    return "due today"
  }

  return days === 1 ? "in 1 day" : `in ${days} days`
}

/** "due MMM D" label for the dashboard strip; "due today" when the run is today. */
export function upcomingDueLabel(rule: RecurringRule): string {
  if (daysUntil(rule.next_run_at) === 0) {
    return "due today"
  }

  return `due ${formatShortDate(rule.next_run_at)}`
}

/** Formats a `YYYY-MM-DD` date as "Jan 5" (no year) for compact due labels. */
export function formatShortDate(value: string): string {
  const date = parseLocalDate(value)

  if (!date) {
    return value
  }

  return new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric" }).format(date)
}

/** English ordinal for a day number: 1st, 2nd, 3rd, 4th, ... 11th-13th, ... 31st. */
export function ordinalDay(day: number): string {
  const remainder = day % 100

  if (remainder >= 11 && remainder <= 13) {
    return `${day}th`
  }

  switch (day % 10) {
    case 1:
      return `${day}st`
    case 2:
      return `${day}nd`
    case 3:
      return `${day}rd`
    default:
      return `${day}th`
  }
}

/**
 * Human cadence label for a rule: "Weekly", "Monthly on the 10th",
 * "Yearly on Mar 1". Falls back to the bare cadence when a parameter is unset.
 */
export function cadenceLabel(rule: RecurringRule): string {
  if (rule.cadence === "weekly") {
    return "Weekly"
  }

  if (rule.cadence === "monthly") {
    return rule.day_of_month === null
      ? "Monthly"
      : `Monthly on the ${ordinalDay(rule.day_of_month)}`
  }

  if (rule.yearly_month !== null && rule.yearly_day !== null) {
    const month = MONTHS_SHORT[rule.yearly_month - 1] ?? ""
    return `Yearly on ${month} ${rule.yearly_day}`.trim()
  }

  return "Yearly"
}
