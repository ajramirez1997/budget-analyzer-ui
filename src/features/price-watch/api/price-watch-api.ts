import { apiRequest } from "@/lib/api/client"
import type {
  NearbyDealsData,
  PriceWatchItemData,
  PriceWatchSummaryData,
} from "@/features/price-watch/types/price-watch-types"

/** `GET /price-watch/summary` — the user's tracked items with price stats. */
export async function getPriceWatchSummary(
  signal?: AbortSignal,
): Promise<PriceWatchSummaryData> {
  return apiRequest<PriceWatchSummaryData>("/price-watch/summary", { signal })
}

/** `GET /price-watch/item?name=` — one item's purchase time series. */
export async function getPriceWatchItem(
  name: string,
  signal?: AbortSignal,
): Promise<PriceWatchItemData> {
  const query = new URLSearchParams({ name })
  return apiRequest<PriceWatchItemData>(`/price-watch/item?${query.toString()}`, { signal })
}

/** `GET /price-watch/nearby` — anonymized deals from other shoppers at the user's merchants. */
export async function getNearbyDeals(
  signal?: AbortSignal,
): Promise<NearbyDealsData> {
  return apiRequest<NearbyDealsData>("/price-watch/nearby", { signal })
}
