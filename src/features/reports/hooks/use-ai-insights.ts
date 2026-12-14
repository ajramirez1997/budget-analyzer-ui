import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  generateAiInsights,
  getAiInsights,
} from "@/features/reports/api/report-api"

/**
 * The AI insights for one budget + current month; generated on the server on
 * first request and cached there afterwards.
 */
export function useAiInsights(budgetId: string) {
  return useQuery({
    queryKey: ["reports", "ai-insights", budgetId],
    queryFn: ({ signal }) => getAiInsights(budgetId, signal),
    enabled: Boolean(budgetId),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

/** Regenerates the AI insights (one fresh AI call, overwrites the cache). */
export function useRegenerateAiInsights(budgetId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => generateAiInsights(budgetId, true),
    onSuccess: (data) => {
      queryClient.setQueryData(["reports", "ai-insights", budgetId], data)
    },
  })
}
