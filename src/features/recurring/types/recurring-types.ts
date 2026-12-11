/** The repetition schedules a recurring rule can follow. */
export type RecurringCadence = "weekly" | "monthly" | "yearly"

/** Budget summary embedded in a recurring rule. */
export interface RecurringBudgetRef {
  id: string
  name: string
  currency: string
}

/** Category summary embedded in a recurring rule. */
export interface RecurringCategoryRef {
  id: string
  name: string
  color: string
  icon: string
}

/**
 * A recurring expense rule. The API always records expenses, so the amount is
 * spent from the linked budget; `weekday` is 0-based with 0 = Monday.
 */
export interface RecurringRule {
  id: string
  name: string
  /** Decimal string ("123.45"), as with every money field from the API. */
  amount: string
  /** Optional merchant stored on the rule ("Netflix"); null when unset. */
  merchant_name: string | null
  /** Payment method recorded on automatically posted expenses. */
  payment_method: string
  currency: string
  budget: RecurringBudgetRef | null
  category: RecurringCategoryRef | null
  cadence: RecurringCadence
  /** 0 = Monday .. 6 = Sunday; only set for weekly rules. */
  weekday: number | null
  /** 1..31, clamped to the month's end by the API; monthly rules only. */
  day_of_month: number | null
  /** 1..12; yearly rules only. */
  yearly_month: number | null
  /** 1..31, clamped at month end; yearly rules only. */
  yearly_day: number | null
  /** The next occurrence as `YYYY-MM-DD`. */
  next_run_at: string
  is_active: boolean
  /** Set when the API skipped occurrences it could not schedule. */
  needs_attention: boolean
}

/** Payload of `GET /recurring/upcoming`: rules due soon and rules already past due. */
export interface UpcomingRecurringData {
  upcoming: RecurringRule[]
  overdue: RecurringRule[]
}

/**
 * Body of `POST /recurring`. Only the cadence's own scheduling params may be
 * sent — weekly requires `weekday`, monthly `day_of_month`, yearly
 * `yearly_month` + `yearly_day`; extra params are rejected with 422.
 */
export interface RecurringCreateRequest {
  name: string
  amount: string
  /** Optional merchant recorded on posted expenses; empty clears it. */
  merchant_name?: string
  /** Payment method recorded on posted expenses; the API defaults to "Other". */
  payment_method?: string
  budget_id: string
  budget_category_id: string
  cadence: RecurringCadence
  weekday?: number
  day_of_month?: number
  yearly_month?: number
  yearly_day?: number
  /** Required on create only; the first date the rule can run. */
  start_date: string
}

/** Body of `PATCH /recurring/:id`; unlike create it cannot move the start date. */
export interface RecurringUpdateRequest {
  name: string
  amount: string
  /** Optional merchant recorded on posted expenses; empty clears it. */
  merchant_name?: string
  /** Payment method recorded on posted expenses; the API defaults to "Other". */
  payment_method?: string
  budget_id: string
  budget_category_id: string
  cadence: RecurringCadence
  weekday?: number
  day_of_month?: number
  yearly_month?: number
  yearly_day?: number
}
