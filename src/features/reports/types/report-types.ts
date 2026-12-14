/** Bucket keys are days (`YYYY-MM-DD`) for short ranges, months (`YYYY-MM`) beyond. */
export type ReportBucket = string

/** Spending totals for one budget over an arbitrary date range. */
export interface ReportData {
  /** `daily` or `monthly` — the bucket granularity used. */
  granularity: "daily" | "monthly"
  /** Bucket keys, oldest first. */
  buckets: string[]
  /** Grand total per bucket, keyed by bucket. */
  total_by_bucket: Record<string, string>
  /** Per-category totals, keyed by bucket. */
  categories: Array<{
    id: string
    name: string
    color: string
    by_bucket: Record<string, string>
  }>
}

/** One merchant's spending total inside the covered range. */
export interface MerchantReport {
  merchant_name: string
  total: string
  transaction_count: number
  last_date: string
}

export interface TopMerchantsData {
  merchants: MerchantReport[]
}

/** One AI-generated spending insight. */
export interface AiInsight {
  title: string
  body: string
  severity: "info" | "warning" | "critical"
}

/** The AI insights for one budget + month. */
export interface AiInsightsData {
  insights: AiInsight[]
  /** The covered month (`YYYY-MM`). */
  month: string
  /** True when served from the cache instead of a fresh AI call. */
  cached: boolean
}
