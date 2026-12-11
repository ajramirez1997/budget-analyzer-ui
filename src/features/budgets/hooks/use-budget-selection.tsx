import { useCallback, useEffect, useMemo, useState } from "react"
import { useBudgets } from "@/features/budgets/hooks/use-budgets"
import {
  BudgetSelectionContext,
  readStoredBudgetId,
  writeStoredBudgetId,
} from "@/features/budgets/hooks/budget-selection-context"

/**
 * Shared "which budget am I looking at" state for the whole workspace: the
 * header switcher writes it and every page (today the dashboard) reads it.
 * The selection persists to localStorage and is re-validated against the
 * fetched budget list whenever it loads or changes, so a stored id that no
 * longer exists — or points at an archived budget — falls back to `undefined`
 * (the API default: newest budget) instead of a dead id.
 */
export function BudgetSelectionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [selectedId, setSelectedId] = useState<string | undefined>(readStoredBudgetId)
  const { data: budgets } = useBudgets()

  // Before the list loads the persisted selection is trusted; afterwards a
  // missing or archived budget falls back to the API default (`undefined`).
  const budgetId = useMemo(() => {
    if (selectedId === undefined) {
      return undefined
    }

    if (budgets === undefined) {
      return selectedId
    }

    return budgets.some(
      (budget) => budget.id === selectedId && budget.archived_at === null,
    )
      ? selectedId
      : undefined
  }, [budgets, selectedId])

  const setBudgetId = useCallback((nextBudgetId: string | undefined) => {
    setSelectedId(nextBudgetId)
    writeStoredBudgetId(nextBudgetId)
  }, [])

  // Drops a stale persisted selection so storage never keeps a dead id; the
  // in-memory fallback already happened through the derived value above.
  useEffect(() => {
    if (budgets !== undefined && selectedId !== undefined && budgetId === undefined) {
      writeStoredBudgetId(undefined)
    }
  }, [budgets, selectedId, budgetId])

  const value = useMemo(() => ({ budgetId, setBudgetId }), [budgetId, setBudgetId])

  return (
    <BudgetSelectionContext.Provider value={value}>
      {children}
    </BudgetSelectionContext.Provider>
  )
}
