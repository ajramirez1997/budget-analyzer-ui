/** One tracked item in the price-watch summary: the user's own purchase stats. */
export interface PriceWatchSummaryItem {
  /** Normalized name (whitespace-squashed + lowercase) used for matching. */
  name: string
  /** Most recent raw name, for display. */
  display_name: string
  currency: string
  last_price: string
  avg_price: string
  min_price: string
  max_price: string
  purchase_count: number
  last_purchased_at: string
  merchants: string[]
}

export interface PriceWatchSummaryData {
  items: PriceWatchSummaryItem[]
}

/** One historical purchase of a tracked item. */
export interface PriceWatchPurchase {
  transaction_date: string
  merchant_name: string | null
  unit_price: string
  quantity: string
}

export interface PriceWatchItemData {
  name: string
  display_name: string
  currency: string
  purchases: PriceWatchPurchase[]
}

/**
 * A nearby-shopper deal: other users recently paid `avg_recent_price` for this
 * item at the same merchant — compared against the user's own last price.
 */
export interface NearbyDeal {
  merchant_name: string
  name: string
  display_name: string
  currency: string
  your_last_price: string
  avg_recent_price: string
  sample_count: number
  discount_pct: string
  last_seen_month: string
}

export interface NearbyDealsData {
  deals: NearbyDeal[]
}
