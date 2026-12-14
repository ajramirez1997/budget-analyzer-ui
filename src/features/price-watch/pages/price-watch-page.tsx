import { useMemo, useState } from "react"
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { TrendingDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  useNearbyDeals,
  usePriceWatchItem,
  usePriceWatchSummary,
} from "@/features/price-watch/hooks/use-price-watch"
import type { NearbyDeal } from "@/features/price-watch/types/price-watch-types"
import { formatMoney } from "@/lib/format"

/**
 * Price Watch: what the user's items cost over time, where they were cheapest,
 * and what other shoppers nearby are paying — all read-only.
 */
export function PriceWatchPage() {
  const { data: summary, isLoading, error, refetch } = usePriceWatchSummary()
  const [selected, setSelected] = useState<string | null>(null)

  const items = summary?.items ?? []

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
      <header className="grid gap-1">
        <p className="text-sm font-medium text-muted-foreground">
          Track what your everyday items cost over time
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Price watch</h1>
      </header>

      {isLoading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />
      ) : error ? (
        <Card className="gap-0 py-0">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-medium">Unable to load price data</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Please try again."}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="gap-0 py-0">
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <TrendingDown className="size-5" aria-hidden="true" />
            </span>
            <p className="font-medium">Nothing to watch yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Buy the same item twice — manually or through a receipt — and its price
              history appears here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ItemsSummaryList items={items} selected={selected} onSelect={setSelected} />
      )}

      {selected && <ItemDetail name={selected} items={items} onBack={() => setSelected(null)} />}
    </div>
  )
}

/** Compact stat rows for every tracked item; clicking one opens its detail. */
function ItemsSummaryList({
  items,
  selected,
  onSelect,
}: {
  items: Array<{
    name: string
    display_name: string
    currency: string
    last_price: string
    avg_price: string
    min_price: string
    max_price: string
    purchase_count: number
    last_purchased_at: string
    merchants: string[]
  }>
  selected: string | null
  onSelect: (name: string | null) => void
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
        <CardTitle className="text-base">Tracked items</CardTitle>
        <CardDescription>
          {items.length === 1 ? "1 item" : `${items.length} items`} · click one for its price
          history
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:px-6"
                onClick={() => onSelect(item.name === selected ? null : item.name)}
                aria-expanded={item.name === selected}
              >
                <div className="grid min-w-0 flex-1 gap-0">
                  <span className="truncate font-medium">{item.display_name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {item.purchase_count} {item.purchase_count === 1 ? "purchase" : "purchases"} ·{" "}
                    {item.merchants.length}{" "}
                    {item.merchants.length === 1 ? "merchant" : "merchants"} · last{" "}
                    {item.last_purchased_at}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-medium tabular-nums">
                    {formatMoney(item.last_price, item.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    avg {formatMoney(item.avg_price, item.currency)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** Detail for one item: trend chart, purchase table, and nearby-shopper deals. */
function ItemDetail({
  name,
  items,
  onBack,
}: {
  name: string
  items: Array<{ name: string; currency: string }>
  onBack: () => void
}) {
  const currency = items.find((item) => item.name === name)?.currency ?? "PHP"
  const { data: detail, isLoading } = usePriceWatchItem(name)
  const { data: nearby } = useNearbyDeals()

  const chartData = useMemo(
    () =>
      (detail?.purchases ?? []).map((purchase) => ({
        date: purchase.transaction_date,
        price: Number(purchase.unit_price),
      })),
    [detail?.purchases],
  )

  const dealsForItem = (nearby?.deals ?? []).filter((deal) => deal.name === name)

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
        <CardTitle className="text-base">{detail?.display_name ?? name}</CardTitle>
        <CardDescription>Unit price across your recorded purchases</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 p-5 sm:p-6">
        {isLoading ? (
          <div className="h-48 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
        ) : (detail?.purchases.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No purchases recorded for this item.</p>
        ) : (
          <>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="var(--muted-foreground)"
                    domain={["auto", "auto"]}
                    tickFormatter={(value: number) => `${value}`}
                  />
                  <Tooltip
                    formatter={(value) => [formatMoney(Number(value), currency), "Unit price"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Merchant</th>
                    <th className="px-3 py-2 font-medium">Qty</th>
                    <th className="px-3 py-2 text-right font-medium">Unit price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detail?.purchases.map((purchase, index) => (
                    <tr key={`${purchase.transaction_date}-${index}`}>
                      <td className="px-3 py-2">{purchase.transaction_date}</td>
                      <td className="px-3 py-2">{purchase.merchant_name ?? "—"}</td>
                      <td className="px-3 py-2 tabular-nums">{purchase.quantity}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatMoney(purchase.unit_price, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <NearbyDeals deals={dealsForItem} />

        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onBack}>
          Close detail
        </Button>
      </CardContent>
    </Card>
  )
}

/** Anonymized prices other shoppers recently paid at the same merchant. */
function NearbyDeals({ deals }: { deals: NearbyDeal[] }) {
  if (deals.length === 0) {
    return null
  }

  return (
    <div className="grid gap-2 rounded-lg border border-border bg-accent/40 p-3">
      <p className="text-sm font-medium">
        Other shoppers nearby <Badge variant="secondary">anonymized</Badge>
      </p>
      {deals.map((deal) => (
        <p key={`${deal.merchant_name}-${deal.name}`} className="text-sm text-muted-foreground">
          Shoppers at {deal.merchant_name} paid{" "}
          <span className="font-medium text-foreground">
            {formatMoney(deal.avg_recent_price, deal.currency)}
          </span>{" "}
          on average in {deal.last_seen_month} ({deal.sample_count}{" "}
          {deal.sample_count === 1 ? "purchase" : "purchases"}) —{" "}
          <span className="font-medium text-foreground">{deal.discount_pct}% cheaper</span> than
          your last {formatMoney(deal.your_last_price, deal.currency)}.
        </p>
      ))}
    </div>
  )
}
