import { useQuery } from "@tanstack/react-query"
import {
  getSpendingReport,
  getTopMerchants,
} from "@/features/reports/api/report-api"

/** Spending totals per bucket and per category for one budget + range. */
export function useSpendingReport(budgetId: string, from: string, to: string) {
  return useQuery({
    queryKey: ["reports", "spending", budgetId, from, to],
    queryFn: ({ signal }) => getSpendingReport(budgetId, from, to, signal),
    enabled: Boolean(budgetId) && Boolean(from) && Boolean(to),
  })
}

/** The top merchants by spending for one budget + range. */
export function useTopMerchants(budgetId: string, from: string, to: string) {
  return useQuery({
    queryKey: ["reports", "merchants", budgetId, from, to],
    queryFn: ({ signal }) => getTopMerchants(budgetId, from, to, signal),
    enabled: Boolean(budgetId) && Boolean(from) && Boolean(to),
  })
}
