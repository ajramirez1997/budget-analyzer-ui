export interface Budget {
  id: string
  name: string
  spending_limit: string
  currency: string
  /** Null while the budget is active; set when it has been archived. */
  archived_at: string | null
}

export interface BudgetSummary {
  spending_limit: string
  total_expenses: string
  remaining_budget: string
  /** Mean expense per transaction ("0.00" when there are none). */
  average_expense: string
  utilization: number
  status: "normal" | "warning" | "exceeded"
}

export interface CategoryBreakdownItem {
  id: string
  name: string
  color: string
  icon: string
  total: string
}

export interface CategorySummary {
  id: string
  name: string
  color: string
  icon: string
}

export interface BudgetSummaryRef {
  id: string
  name: string
  currency: string
}

export interface TransactionItem {
  id: string
  name: string
  /** Whole units (the API rejects decimals); sent as a decimal string. */
  quantity: string
  unit_price: string
  line_total: string
}

export interface TransactionSummary {
  id: string
  budget_id: string
  budget_category_id: string
  merchant_name: string | null
  description: string
  amount: string
  transaction_date: string
  payment_method: string
  notes: string | null
  category: CategorySummary | null
  budget: BudgetSummaryRef | null
  items: TransactionItem[] | null
}

/**
 * One bucket of the budget's spending trend. `period` is a `YYYY-MM` month
 * key or a `YYYY-MM-DD` day key depending on the selected chart range.
 */
export interface MonthlySpendingPoint {
  period: string
  total: string
}

/** The chart windows the dashboard offers. */
export type DashboardRange = "year" | "6m" | "week"

export interface DashboardData {
  budget: Budget | null
  summary: BudgetSummary
  monthly_spending: MonthlySpendingPoint[]
  category_breakdown: CategoryBreakdownItem[]
  recent_transactions: TransactionSummary[]
  categories: BudgetCategory[]
  available_budgets: Budget[]
}

export interface BudgetCategory {
  id: string
  name: string
  color: string
  icon: string
  is_default: boolean
  is_active: boolean
}

export interface CreateBudgetRequest {
  name: string
  spending_limit: string
  currency: string
}

export interface UpdateBudgetRequest {
  name?: string
  spending_limit?: string
  currency?: string
}

/** Body of `POST /budgets/:id/move-expenses`. */
export interface MoveBudgetExpensesRequest {
  target_budget_id: string
}

export interface CreateCategoryRequest {
  name: string
  color: string
  icon: string
}

export interface UpdateCategoryRequest {
  name?: string
  color?: string
  icon?: string
}

export interface CategoryDeleteResponse {
  archived: boolean
}
