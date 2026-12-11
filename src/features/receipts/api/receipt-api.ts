import { apiRequest, apiRequestWithMeta, ApiError } from "@/lib/api/client"
import type {
  Receipt,
  PaginatedReceipts,
  ReceiptFilters,
  ReceiptFormOptions,
  ConfirmReceiptRequest,
  PaginationMeta,
  UploadReceiptDetails,
  UploadReceiptResponse,
} from "@/features/receipts/types/receipt-types"

/** `POST /receipts` — uploads a receipt file with the uploader's details. */
export async function uploadReceipt(
  file: File,
  initial: UploadReceiptDetails,
  onProgress?: (progress: number) => void,
  csrfToken?: string,
): Promise<UploadReceiptResponse> {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("budget_id", initial.budget_id)
  formData.append("description", initial.description.trim())
  formData.append("notes", initial.notes.trim())

  const headers = new Headers()
  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken)
  }
  // Don't set Content-Type for FormData; browser sets it with boundary

  // Use XMLHttpRequest for progress tracking
  if (onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open("POST", `${(import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/+$/, "")}/receipts`)
      xhr.withCredentials = true

      if (csrfToken) {
        xhr.setRequestHeader("X-CSRF-Token", csrfToken)
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100))
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const payload = JSON.parse(xhr.responseText)
            if (payload.success && payload.data) {
              resolve(payload.data)
            } else {
              reject(new ApiError("Invalid response format", xhr.status))
            }
          } catch {
            reject(new ApiError("Failed to parse response", xhr.status))
          }
        } else {
          try {
            const payload = JSON.parse(xhr.responseText)
            const message = payload.message ?? "Upload failed"
            reject(new ApiError(message, xhr.status))
          } catch {
            reject(new ApiError("Upload failed", xhr.status))
          }
        }
      }

      xhr.onerror = () => reject(new ApiError("Network error during upload", 0))
      xhr.send(formData)
    })
  }

  // Without progress tracking, use standard fetch
  return apiRequest<UploadReceiptResponse>("/receipts", {
    method: "POST",
    headers,
    body: formData,
  })
}

/** `GET /receipts/:id` — fetches a single receipt by ID. */
export async function getReceipt(id: string, signal?: AbortSignal): Promise<Receipt> {
  return apiRequest<Receipt>(`/receipts/${encodeURIComponent(id)}`, { signal })
}

/** `GET /receipts` — lists receipts with optional status filter and pagination. */
export async function listReceipts(
  params?: ReceiptFilters,
  signal?: AbortSignal,
): Promise<PaginatedReceipts> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set("page", params.page.toString())
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString())
  if (params?.status) searchParams.set("status", params.status)

  const query = searchParams.toString()
  const response = await apiRequestWithMeta<Receipt[]>(
    `/receipts${query ? `?${query}` : ""}`,
    { signal },
  )

  // Validate pagination meta
  if (
    !response.meta ||
    typeof response.meta !== "object" ||
    typeof (response.meta as Record<string, unknown>).page !== "number" ||
    typeof (response.meta as Record<string, unknown>).page_size !== "number" ||
    typeof (response.meta as Record<string, unknown>).total_items !== "number" ||
    typeof (response.meta as Record<string, unknown>).total_pages !== "number"
  ) {
    throw new ApiError("The server returned invalid pagination details.", 502)
  }

  return { data: response.data, meta: response.meta as PaginationMeta }
}

/** `POST /receipts/:id/confirm` — confirms the receipt and creates an expense. */
export async function confirmReceipt(
  id: string,
  data: ConfirmReceiptRequest,
  csrfToken: string,
): Promise<{ receipt_id: string; transaction_id: string; message: string }> {
  return apiRequest<{ receipt_id: string; transaction_id: string; message: string }>(`/receipts/${encodeURIComponent(id)}/confirm`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `POST /receipts/:id/discard` — discards the receipt (user rejected extraction). */
export async function discardReceipt(id: string, csrfToken: string): Promise<void> {
  await apiRequest<void>(`/receipts/${encodeURIComponent(id)}/discard`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `POST /receipts/:id/process` — re-triggers OCR processing after a failure. */
export async function processReceipt(id: string, csrfToken: string): Promise<void> {
  await apiRequest<void>(`/receipts/${encodeURIComponent(id)}/process`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `GET /receipts/:id/download` — downloads the original receipt file. */
export async function downloadReceipt(id: string, signal?: AbortSignal): Promise<Blob> {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/+$/, "")
  const response = await fetch(`${apiBaseUrl}/receipts/${encodeURIComponent(id)}/download`, {
    signal,
    credentials: "include",
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    const message = (payload as Record<string, unknown>).message ?? "Download failed"
    throw new ApiError(message as string, response.status)
  }

  return response.blob()
}

/** `GET /receipts/form-options` — fetches budgets, categories, and merchants for the review form. */
export async function getReceiptFormOptions(signal?: AbortSignal): Promise<ReceiptFormOptions> {
  return apiRequest<ReceiptFormOptions>("/receipts/form-options", { signal })
}

// Re-export types for consumers
export type { Receipt, PaginatedReceipts, ReceiptFilters, ReceiptFormOptions, ConfirmReceiptRequest, UploadReceiptResponse }