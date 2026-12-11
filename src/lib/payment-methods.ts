/**
 * The payment methods the API accepts for transactions and recurring rules.
 * The backend normalizes unknown or empty values to "Other", so every entry
 * here is guaranteed to be accepted; forms offer them all in their dropdown.
 */
export const PAYMENT_METHODS = [
  "Cash",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "E-wallet",
  "Other",
]
