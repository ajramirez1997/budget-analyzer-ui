/** Status of a receipt in the OCR + AI extraction pipeline. */
export type ReceiptStatus =
  | "pending"
  | "processing"
  | "extracted"
  | "reviewed"
  | "confirmed"
  | "discarded"
  | "failed"

/**
 * User-facing pipeline stage shown in the UI. The raw statuses above are
 * grouped: "processing" covers queued/running OCR work, "review" covers
 * extracted data waiting for the user, and the rest are terminal states.
 */
export type ReceiptStage =
  | "processing"
  | "review"
  | "confirmed"
  | "discarded"
  | "failed"

/** Raw OCR + AI extracted data structure from the receipt. */
export interface ExtractedReceiptData {
  merchant?: string
  date?: string
  total?: string
  currency?: string
  /** The payment method printed on the receipt (e.g. "GCash") — mapped to the canonical list. */
  payment_method?: string
  items?: ExtractedReceiptItem[]
  /** AI/keyword category suggestion — usually an exact user category name. */
  category_suggestion?: string
  /** Per-field confidence (0-1) reported by the AI, e.g. { total: 0.7 }. */
  confidence?: Record<string, number>
}

/** Individual item extracted from the receipt. */
export interface ExtractedReceiptItem {
  name: string
  quantity: string
  unit_price: string
  line_total: string
}

/** A receipt uploaded by the user. */
export interface Receipt {
  id: string
  original_filename: string
  mime_type: string
  file_size_bytes: number
  ocr_raw_text: string | null
  extracted_data: ExtractedReceiptData | null
  status: ReceiptStatus
  error_message: string | null
  /** The budget the uploader chose, with its resolved name for display. */
  budget_id?: string | null
  budget_name?: string | null
  /** The uploader's own description and notes — authoritative over OCR/AI. */
  user_description?: string | null
  user_notes?: string | null
  uploaded_at: string
  processed_at: string | null
  reviewed_at: string | null
  items?: ReceiptItem[]
  transaction_id?: string | null
}

/** Pagination metadata from the API. */
export interface PaginationMeta {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  from: number | null
  to: number | null
}

/** Paginated response for receipt lists. */
export interface PaginatedReceipts {
  data: Receipt[]
  meta: PaginationMeta
}

/** Filters for listing receipts. */
export interface ReceiptFilters {
  page?: number
  page_size?: number
  /** Pipeline stage filter; the API expands it to the raw statuses it covers. */
  status?: ReceiptStage
}

/** Receipt item for normalized storage (from receipt_items table). */
export interface ReceiptItem {
  id: string
  receipt_id: string
  name: string
  quantity: string
  unit_price: string
  line_total: string
  created_at: string
}

/** Merchant option for autocomplete. */
export interface MerchantOption {
  id: string
  name: string
}

/** Category option with icon preview. */
export interface CategoryOption {
  id: string
  name: string
  color: string
  icon: string
  is_default: boolean
  is_active: boolean
}

/** Budget option for selection. */
export interface BudgetOption {
  id: string
  name: string
  spending_limit: string
  currency: string
}

/** Form options for the receipt review form. */
export interface ReceiptFormOptions {
  budgets: BudgetOption[]
  categories: CategoryOption[]
  merchants: MerchantOption[]
}

/** Data needed to confirm a receipt and create an expense. */
export interface ConfirmReceiptRequest {
  merchant_name?: string
  description: string
  /** Omitted when item rows are present — the backend derives the total from them. */
  amount?: string
  transaction_date: string
  payment_method: string
  notes?: string
  budget_id: string
  budget_category_id: string
  items?: Array<{
    name: string
    quantity: string
    unit_price: string
  }>
  /** Records the expense even when the backend flags a likely duplicate. */
  force?: boolean
}

/** Details captured at upload time, sent to the backend with the file. */
export interface UploadReceiptDetails {
  budget_id: string
  description: string
  notes: string
}

/** Upload response from the API. */
export interface UploadReceiptResponse {
  id: string
  status: string
  message: string
}