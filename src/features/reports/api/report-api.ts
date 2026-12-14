import { apiRequest } from "@/lib/api/client"
import type {
  AiInsightsData,
  ReportData,
  TopMerchantsData,
} from "@/features/reports/types/report-types"

/** `GET /reports/spending` — spending totals per bucket and per category. */
export async function getSpendingReport(
  budgetId: string,
  from: string,
  to: string,
  signal?: AbortSignal,
): Promise<ReportData> {
  const query = new URLSearchParams({ budget_id: budgetId, from, to })
  return apiRequest<ReportData>(`/reports/spending?${query.toString()}`, { signal })
}

/** `GET /reports/merchants` — the top merchants by spending. */
export async function getTopMerchants(
  budgetId: string,
  from: string,
  to: string,
  signal?: AbortSignal,
): Promise<TopMerchantsData> {
  const query = new URLSearchParams({ budget_id: budgetId, from, to })
  return apiRequest<TopMerchantsData>(`/reports/merchants?${query.toString()}`, { signal })
}

/**
 * `GET /reports/ai-insights` — the AI insights for the current month,
 * generating and caching them on first request.
 */
export async function getAiInsights(
  budgetId: string,
  signal?: AbortSignal,
): Promise<AiInsightsData> {
  const query = new URLSearchParams({ budget_id: budgetId })
  return apiRequest<AiInsightsData>(`/reports/ai-insights?${query.toString()}`, { signal })
}

/**
 * `POST /reports/ai-insights` — regenerates the AI insights (one AI call).
 * `force` bypasses the monthly cache.
 */
export async function generateAiInsights(
  budgetId: string,
  force: boolean,
  signal?: AbortSignal,
): Promise<AiInsightsData> {
  const query = new URLSearchParams({ budget_id: budgetId })
  if (force) {
    query.set("force", "true")
  }
  return apiRequest<AiInsightsData>(`/reports/ai-insights?${query.toString()}`, {
    method: "POST",
    signal,
  })
}
