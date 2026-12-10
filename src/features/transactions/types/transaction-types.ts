export interface TransactionItem {
  id: string
  name: string
  /** Whole units (the API rejects decimals); sent as a decimal string. */
  quantity: string
  unit_price: string
  line_total: string
}

export interface TransactionCategory {
  id: string
  name: string
  color: string
  icon: string
}

export interface TransactionBudget {
  id: string
  name: string
  currency: string
}

export interface Transaction {
  id: string
  budget_id: string
  budget_category_id: string
  merchant_name: string | null
  description: string
  amount: string
  transaction_date: string
  payment_method: string
  notes: string | null
  category: TransactionCategory | null
  budget: TransactionBudget | null
  items: TransactionItem[] | null
}

export interface BudgetOption {
  id: string
  name: string
  spending_limit: string
  currency: string
}

export interface CategoryOption {
  id: string
  name: string
  color: string
  icon: string
  is_default: boolean
  is_active: boolean
}

export interface MerchantOption {
  id: string
  name: string
}

export interface FormOptions {
  budgets: BudgetOption[]
  categories: CategoryOption[]
  merchants: MerchantOption[]
}

export interface TransactionItemInput {
  name: string
  quantity: string
  unit_price: string
}

export interface CreateTransactionRequest {
  budget_id: string
  budget_category_id: string
  merchant_name?: string
  description: string
  amount?: string
  transaction_date: string
  payment_method: string
  notes?: string
  items?: TransactionItemInput[]
}

export type UpdateTransactionRequest = CreateTransactionRequest

export interface ItemPriceHistoryResponse {
  prices: Array<{
    merchant_name: string | null
    unit_price: string
    transaction_date: string
  }>
}

export interface PaginationMeta {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  from: number | null
  to: number | null
}

export type PaymentMethod = "Cash" | "Debit Card" | "Credit Card" | "Bank Transfer" | "E-wallet" | "Other"

export const PAYMENT_METHODS: PaymentMethod[] = [
  "Cash",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "E-wallet",
  "Other",
]
