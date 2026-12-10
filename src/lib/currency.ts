/**
 * The currencies the budget API accepts. The backend validates against this
 * same closed list, so every entry here is guaranteed to be accepted; the
 * budget dialog offers them all in its currency dropdown.
 */
export interface CurrencyOption {
  code: string
  label: string
}

/** Currency options for the budget dialog, ordered with the home currency first. */
export const CURRENCIES: CurrencyOption[] = [
  { code: "PHP", label: "Philippine peso" },
  { code: "USD", label: "US dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British pound" },
  { code: "JPY", label: "Japanese yen" },
  { code: "CNY", label: "Chinese yuan" },
  { code: "KRW", label: "South Korean won" },
  { code: "SGD", label: "Singapore dollar" },
  { code: "HKD", label: "Hong Kong dollar" },
  { code: "TWD", label: "New Taiwan dollar" },
  { code: "AUD", label: "Australian dollar" },
  { code: "NZD", label: "New Zealand dollar" },
  { code: "CAD", label: "Canadian dollar" },
  { code: "CHF", label: "Swiss franc" },
  { code: "SEK", label: "Swedish krona" },
  { code: "NOK", label: "Norwegian krone" },
  { code: "DKK", label: "Danish krone" },
  { code: "INR", label: "Indian rupee" },
  { code: "IDR", label: "Indonesian rupiah" },
  { code: "THB", label: "Thai baht" },
  { code: "MYR", label: "Malaysian ringgit" },
  { code: "VND", label: "Vietnamese dong" },
  { code: "AED", label: "UAE dirham" },
  { code: "SAR", label: "Saudi riyal" },
  { code: "MXN", label: "Mexican peso" },
  { code: "BRL", label: "Brazilian real" },
  { code: "ZAR", label: "South African rand" },
]
