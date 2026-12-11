import { createContext, useContext } from "react"

/** The localStorage key the selected budget id persists under. */
export const BUDGET_SELECTION_STORAGE_KEY = "budget-analyzer:selected-budget"

export type BudgetSelectionContextValue = {
  /** Selected budget id; `undefined` lets the API pick the newest budget. */
  budgetId: string | undefined
  /** Selects a budget (persisted), or clears the selection with `undefined`. */
  setBudgetId: (budgetId: string | undefined) => void
}

/** Holds the workspace-wide budget selection; null until the provider mounts. */
export const BudgetSelectionContext = createContext<BudgetSelectionContextValue | null>(null)

/** Reads the persisted selection, returning `undefined` when nothing is stored. */
export function readStoredBudgetId(): string | undefined {
  try {
    return window.localStorage.getItem(BUDGET_SELECTION_STORAGE_KEY) ?? undefined
  } catch {
    // Private-mode browsers can refuse localStorage; treat as no selection.
    return undefined
  }
}

/** Persists the selection; removing the entry when it is cleared. Best-effort. */
export function writeStoredBudgetId(budgetId: string | undefined): void {
  try {
    if (budgetId === undefined) {
      window.localStorage.removeItem(BUDGET_SELECTION_STORAGE_KEY)
    } else {
      window.localStorage.setItem(BUDGET_SELECTION_STORAGE_KEY, budgetId)
    }
  } catch {
    // Persisting is best-effort; the in-memory selection still works.
  }
}

/** Access the workspace-wide budget selection; requires the provider above. */
export function useBudgetSelection(): BudgetSelectionContextValue {
  const context = useContext(BudgetSelectionContext)
  if (!context) {
    throw new Error("useBudgetSelection must be used within a BudgetSelectionProvider.")
  }
  return context
}
