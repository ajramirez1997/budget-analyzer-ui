import { Link } from "react-router-dom"
import { TrendingDown } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useNearbyDeals } from "@/features/price-watch/hooks/use-price-watch"
import { formatMoney } from "@/lib/format"

/**
 * Dashboard card: anonymized prices other shoppers recently paid at the same
 * merchants, surfaced when they beat the user's own last price by the
 * backend's deal threshold. Renders nothing while loading or when quiet.
 */
export function NearbyDealsCard() {
  const { data, isLoading } = useNearbyDeals()
  const deals = data?.deals ?? []

  if (isLoading || deals.length === 0) {
    return null
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingDown className="size-4 text-primary" aria-hidden="true" />
          Nearby deals
        </CardTitle>
        <CardDescription>
          What other shoppers pay at your merchants — anonymized, last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2 p-5 sm:p-6">
        {deals.map((deal) => (
          <p
            key={`${deal.merchant_name}-${deal.name}`}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
          >
            <span className="min-w-0">
              <span className="font-medium">{deal.display_name}</span>{" "}
              <span className="text-muted-foreground">at {deal.merchant_name}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              {formatMoney(deal.avg_recent_price, deal.currency)}{" "}
              <span className="text-emerald-700 dark:text-emerald-300">
                ({deal.discount_pct}% cheaper)
              </span>
            </span>
          </p>
        ))}
        <Link
          to="/price-watch"
          className="w-fit rounded-sm text-sm font-medium text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          See your price watch
        </Link>
      </CardContent>
    </Card>
  )
}
