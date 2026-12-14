import { useQuery } from "@tanstack/react-query"
import {
  getNearbyDeals,
  getPriceWatchItem,
  getPriceWatchSummary,
} from "@/features/price-watch/api/price-watch-api"
import type {
  NearbyDealsData,
  PriceWatchItemData,
  PriceWatchSummaryData,
} from "@/features/price-watch/types/price-watch-types"

/** The user's tracked items with aggregated price stats. */
export function usePriceWatchSummary() {
  return useQuery<PriceWatchSummaryData>({
    queryKey: ["price-watch", "summary"],
    queryFn: ({ signal }) => getPriceWatchSummary(signal),
  })
}

/** One item's purchase time series; disabled until a name is selected. */
export function usePriceWatchItem(name: string | null) {
  return useQuery<PriceWatchItemData>({
    queryKey: ["price-watch", "item", name],
    queryFn: ({ signal }) => getPriceWatchItem(name as string, signal),
    enabled: Boolean(name),
  })
}

/**
 * Anonymized deals from other shoppers at the user's merchants, for items the
 * user bought recently (30-day window, sample of 2+ purchases).
 */
export function useNearbyDeals() {
  return useQuery<NearbyDealsData>({
    queryKey: ["price-watch", "nearby"],
    queryFn: ({ signal }) => getNearbyDeals(signal),
    staleTime: 60_000,
  })
}
