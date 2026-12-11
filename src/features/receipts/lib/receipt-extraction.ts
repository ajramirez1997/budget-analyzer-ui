import type { CategoryOption } from "@/features/receipts/types/receipt-types"

/**
 * Maps a raw payment-method string from the receipt ("GCash", "Visa", …) onto
 * the canonical payment methods the app and API accept.
 */
export function mapPaymentMethod(raw?: string | null): string {
  const value = raw?.trim().toLowerCase() ?? ""
  if (!value) {
    return "Cash"
  }
  if (
    value.includes("gcash") ||
    value.includes("maya") ||
    value.includes("e-wallet") ||
    value.includes("ewallet") ||
    value.includes("wallet") ||
    value.includes("qr")
  ) {
    return "E-wallet"
  }
  if (value.includes("visa") || value.includes("mastercard") || value.includes("amex") || value.includes("credit")) {
    return "Credit Card"
  }
  if (value.includes("debit")) {
    return "Debit Card"
  }
  if (value.includes("bank") || value.includes("transfer")) {
    return "Bank Transfer"
  }
  if (value.includes("cash")) {
    return "Cash"
  }
  return "Other"
}

/**
 * Best category for the AI's suggestion: exact name match first (the backend
 * prompts the AI with the user's real category names), then either-side
 * containment. Returns undefined when nothing matches — the caller falls back
 * to the user's first category.
 */
export function matchCategory(
  suggestion: string | null | undefined,
  categories: CategoryOption[],
): CategoryOption | undefined {
  const needle = suggestion?.trim().toLowerCase()
  if (!needle) {
    return undefined
  }
  return (
    categories.find((category) => category.name.toLowerCase() === needle) ??
    categories.find(
      (category) =>
        category.name.toLowerCase().includes(needle) ||
        needle.includes(category.name.toLowerCase()),
    )
  )
}

/**
 * One synthesized line item from the user's expense description and the
 * receipt total — used when the receipt prints no item rows.
 */
export function synthesizeItem(
  description: string,
  total: string,
): { name: string; quantity: string; unit_price: string; line_total: string } {
  return {
    name: description.trim().slice(0, 80),
    quantity: "1",
    unit_price: total,
    line_total: total,
  }
}
