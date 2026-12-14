import { apiRequest, apiRequestWithMeta, ApiError } from "@/lib/api/client"
import type {
  Transaction,
  FormOptions,
  CreateTransactionRequest,
  UpdateTransactionRequest,
  ItemPriceHistoryResponse,
  PaginationMeta,
} from "@/features/transactions/types/transaction-types"

export interface TransactionFilters {
  page?: number
  page_size?: number
}

/**
 * `GET /transactions/export.csv` — downloads the CSV export for an inclusive
 * date range (omit both bounds for all transactions).
 */
export async function exportTransactionsCsv(
  from: string | null,
  to: string | null,
  signal?: AbortSignal,
): Promise<Blob> {
  const query = new URLSearchParams()
  if (from) {
    query.set("from", from)
  }
  if (to) {
    query.set("to", to)
  }
  const suffix = query.toString()
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/+$/, "")

  const response = await fetch(
    `${apiBaseUrl}/transactions/export.csv${suffix ? `?${suffix}` : ""}`,
    { signal, credentials: "include" },
  )

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    const message =
      (payload as Record<string, unknown>).message ?? "CSV export failed"
    throw new ApiError(message as string, response.status)
  }

  return response.blob()
}

export interface PaginatedTransactions {
  data: Transaction[]
  meta: PaginationMeta
}

/** Type guard: the API's pagination `meta` must contain all four counters. */
function isPaginationMeta(value: unknown): value is PaginationMeta {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const meta = value as Record<string, unknown>

  return (
    typeof meta.page === "number" &&
    typeof meta.page_size === "number" &&
    typeof meta.total_items === "number" &&
    typeof meta.total_pages === "number"
  )
}

/**
 * `GET /transactions?page=&page_size=` — returns one page of transactions plus
 * the pagination metadata from the envelope's `meta` field; fails loudly when
 * the API omits valid pagination details.
 */
export async function getTransactions(
  params?: TransactionFilters,
  signal?: AbortSignal,
): Promise<PaginatedTransactions> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set("page", params.page.toString())
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString())

  const query = searchParams.toString()
  const response = await apiRequestWithMeta<Transaction[]>(
    `/transactions${query ? `?${query}` : ""}`,
    { signal },
  )

  if (!isPaginationMeta(response.meta)) {
    throw new ApiError("The server returned invalid pagination details.", 502)
  }

  return { data: response.data, meta: response.meta }
}

/** `GET /transactions/:id` — one transaction with its item breakdown. */
export async function getTransaction(id: string, signal?: AbortSignal): Promise<Transaction> {
  return apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}`, { signal })
}

/** `POST /transactions` — records an expense; amount XOR items drive the total. */
export async function createTransaction(
  data: CreateTransactionRequest,
  csrfToken: string,
): Promise<Transaction> {
  return apiRequest<Transaction>("/transactions", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `PATCH /transactions/:id` — replaces the editable fields of an expense. */
export async function updateTransaction(
  id: string,
  data: UpdateTransactionRequest,
  csrfToken: string,
): Promise<Transaction> {
  return apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `DELETE /transactions/:id` — permanently removes the expense. */
export async function deleteTransaction(id: string, csrfToken: string): Promise<void> {
  await apiRequest(`/transactions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `GET /transactions/form-options` — budgets, categories, and merchants the form can offer. */
export async function getFormOptions(signal?: AbortSignal): Promise<FormOptions> {
  return apiRequest<FormOptions>("/transactions/form-options", { signal })
}

/**
 * `GET /transactions/item-price-history?name=` — the latest saved unit price
 * per merchant for an item name, used to spot price changes over time;
 * `excludeTransactionId` omits the transaction being edited from its own history.
 */
export async function getItemPriceHistory(
  name: string,
  excludeTransactionId?: string,
  signal?: AbortSignal,
): Promise<ItemPriceHistoryResponse> {
  const params = new URLSearchParams()
  params.set("name", name)
  if (excludeTransactionId) {
    params.set("exclude_transaction_id", excludeTransactionId)
  }

  return apiRequest<ItemPriceHistoryResponse>(
    `/transactions/item-price-history?${params.toString()}`,
    { signal },
  )
}
