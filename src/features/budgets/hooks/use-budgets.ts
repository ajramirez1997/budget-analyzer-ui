import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { getDashboard, getBudgets, getBudget, createBudget, updateBudget, deleteBudget } from "@/features/budgets/api/budget-api"
import type { CreateBudgetRequest, DashboardRange, UpdateBudgetRequest } from "@/features/budgets/types/budget-types"

/**
 * Queries the dashboard aggregate for one budget (defaults to the newest
 * budget). `range` scopes the trend chart and category breakdown.
 */
export function useDashboard(budgetId?: string, range?: DashboardRange) {
  return useQuery({
    queryKey: ["dashboard", budgetId ?? null, range ?? null],
    queryFn: () => getDashboard(budgetId, range),
  })
}

/** Queries the full budget list. */
export function useBudgets() {
  return useQuery({
    queryKey: ["budgets"],
    queryFn: getBudgets,
  })
}

/** Queries one budget by UUID; disabled until an id is available. */
export function useBudget(id: string) {
  return useQuery({
    queryKey: ["budgets", id],
    queryFn: () => getBudget(id),
    enabled: !!id,
  })
}

/** Creates a budget; invalidates the budget list and dashboard aggregates. */
export function useCreateBudget(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateBudgetRequest) => createBudget(data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Updates a budget; invalidates the budget list and dashboard aggregates. */
export function useUpdateBudget(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBudgetRequest }) => updateBudget(id, data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Deletes a budget; invalidates the budget list and dashboard aggregates. */
export function useDeleteBudget(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteBudget(id, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}