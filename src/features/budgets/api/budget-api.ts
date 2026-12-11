import { apiRequest } from "@/lib/api/client"
import type {
  Budget,
  BudgetCategory,
  DashboardData,
  DashboardRange,
  CreateBudgetRequest,
  UpdateBudgetRequest,
  MoveBudgetExpensesRequest,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  CategoryDeleteResponse,
} from "@/features/budgets/types/budget-types"

/** The server's curated category icon catalog, shared by the picker and validation. */
export interface CategoryIcons {
  icons: string[]
}

/**
 * Fetches the category icon catalog. The list is server-defined and stable,
 * so it is fetched once and cached for the session.
 */
export async function getCategoryIcons(signal?: AbortSignal): Promise<CategoryIcons> {
  return apiRequest<CategoryIcons>("/category-icons", { signal })
}

/**
 * `GET /dashboard` — aggregate summary for one budget; without a budget id the
 * API returns the newest budget, and accounts without budgets get nulls/zeros.
 */
/**
 * Fetches the dashboard for a budget. `range` scopes the trend chart and the
 * category breakdown; omitted keeps the budget's full zero-filled trajectory.
 */
export async function getDashboard(
  budgetId?: string,
  range?: DashboardRange,
): Promise<DashboardData> {
  const searchParams = new URLSearchParams()
  if (budgetId) {
    searchParams.set("budget_id", encodeURIComponent(budgetId))
  }
  if (range) {
    searchParams.set("range", range)
  }

  const query = searchParams.toString()
  return apiRequest<DashboardData>(`/dashboard${query ? `?${query}` : ""}`)
}

/** `GET /budgets` — all budgets for the signed-in account. */
export async function getBudgets(): Promise<Budget[]> {
  return apiRequest<Budget[]>("/budgets")
}

/** `GET /budgets/:id` — a single budget by UUID. */
export async function getBudget(id: string): Promise<Budget> {
  return apiRequest<Budget>(`/budgets/${id}`)
}

/** `POST /budgets` — creates a named budget; names must be unique per account. */
export async function createBudget(data: CreateBudgetRequest, csrfToken: string): Promise<Budget> {
  return apiRequest<Budget>("/budgets", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `PATCH /budgets/:id` — updates the name, amounts, or currency of a budget. */
export async function updateBudget(id: string, data: UpdateBudgetRequest, csrfToken: string): Promise<Budget> {
  return apiRequest<Budget>(`/budgets/${id}`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/**
 * `DELETE /budgets/:id` — removes a budget; the API refuses (422) while
 * transactions still reference it or when it is the account's last budget.
 */
export async function deleteBudget(id: string, csrfToken: string): Promise<void> {
  return apiRequest<void>(`/budgets/${id}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `POST /budgets/:id/archive` — archives a budget instead of deleting it; the
 * API refuses (422) when the budget still has transactions or is the last
 * active one.
 */
export async function archiveBudget(id: string, csrfToken: string): Promise<void> {
  return apiRequest<void>(`/budgets/${id}/archive`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `POST /budgets/:id/restore` — returns an archived budget to active use. */
export async function restoreBudget(id: string, csrfToken: string): Promise<Budget> {
  return apiRequest<Budget>(`/budgets/${id}/restore`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `POST /budgets/:id/move-expenses` — moves every expense to the target
 * budget and deletes the source; the target must exist, differ from the
 * source, and be active.
 */
export async function moveBudgetExpenses(
  id: string,
  data: MoveBudgetExpensesRequest,
  csrfToken: string,
): Promise<void> {
  return apiRequest<void>(`/budgets/${id}/move-expenses`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `GET /categories` — all categories, including archived ones. */
export async function getCategories(): Promise<BudgetCategory[]> {
  return apiRequest<BudgetCategory[]>("/categories")
}

/** `GET /categories/:id` — a single category by UUID. */
export async function getCategory(id: string): Promise<BudgetCategory> {
  return apiRequest<BudgetCategory>(`/categories/${id}`)
}

/** `POST /categories` — creates a custom expense category. */
export async function createCategory(data: CreateCategoryRequest, csrfToken: string): Promise<BudgetCategory> {
  return apiRequest<BudgetCategory>("/categories", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `PATCH /categories/:id` — renames, recolors, or re-icons a category. */
export async function updateCategory(id: string, data: UpdateCategoryRequest, csrfToken: string): Promise<BudgetCategory> {
  return apiRequest<BudgetCategory>(`/categories/${id}`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/**
 * `DELETE /categories/:id` — the API archives a category that expenses still
 * reference instead of deleting it; the response reports what happened.
 */
export async function deleteCategory(id: string, csrfToken: string): Promise<CategoryDeleteResponse> {
  return apiRequest<CategoryDeleteResponse>(`/categories/${id}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}