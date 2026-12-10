import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { getItemPriceHistory } from "@/features/transactions/api/transaction-api"
import type { ItemPriceHistoryResponse } from "@/features/transactions/types/transaction-types"

export type ItemPriceEntry = ItemPriceHistoryResponse["prices"][number]

/**
 * Mirrors the Laravel form: item names are debounced, then every unique name is
 * fetched in parallel and keyed by its normalized value.
 */
export function useItemPriceHistories(
  names: string[],
  excludeTransactionId?: string,
) {
  const [debouncedNames, setDebouncedNames] = useState<string[]>([])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedNames(names)
    }, 350)

    return () => {
      window.clearTimeout(timeout)
    }
  }, [names])

  const query = useQuery<Record<string, ItemPriceEntry[]>>({
    queryKey: [
      "transactions",
      "item-price-histories",
      debouncedNames,
      excludeTransactionId ?? null,
    ],
    queryFn: async ({ signal }) => {
      const entries = await Promise.all(
        debouncedNames.map(async (name) => {
          const response = await getItemPriceHistory(
            name,
            excludeTransactionId,
            signal,
          )

          return [name, response.prices] as const
        }),
      )

      return Object.fromEntries(entries)
    },
    enabled: debouncedNames.length > 0,
    staleTime: 30_000,
  })

  return {
    histories: query.data ?? {},
    isLoading: debouncedNames.length > 0 && query.isPending,
    error: query.error instanceof Error ? query.error.message : null,
  }
}
