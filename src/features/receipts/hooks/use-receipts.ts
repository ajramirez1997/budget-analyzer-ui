import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { Query } from "@tanstack/react-query"
import {
  uploadReceipt,
  getReceipt,
  listReceipts,
  confirmReceipt,
  discardReceipt,
  processReceipt,
  downloadReceipt,
  getReceiptFormOptions,
  type Receipt,
  type PaginatedReceipts,
  type ReceiptFilters,
  type ConfirmReceiptRequest,
  type ReceiptFormOptions,
  type UploadReceiptResponse,
} from "@/features/receipts/api/receipt-api"

const PAGE_SIZE = 20

/** Queries one page of receipts with optional status filter. */
export function useReceipts(params?: ReceiptFilters, refetchInterval?: number | false) {
  return useQuery<PaginatedReceipts>({
    queryKey: ["receipts", "list", params?.page ?? 1, params?.page_size ?? PAGE_SIZE, params?.status ?? "all"],
    queryFn: ({ signal }) => listReceipts({ ...params, page_size: PAGE_SIZE }, signal),
    refetchInterval,
  })
}

/** Queries a single receipt by ID; disabled until an id is available. */
export function useReceipt(
  id: string,
  refetchInterval?: number | false | ((query: Query<Receipt>) => number | false | undefined),
) {
  return useQuery<Receipt>({
    queryKey: ["receipts", "detail", id],
    queryFn: ({ signal }) => getReceipt(id, signal),
    enabled: !!id,
    refetchInterval,
  })
}

/** Uploads a receipt file with progress tracking and the uploader's details. */
export function useUploadReceipt(csrfToken: string) {
  const queryClient = useQueryClient()

  return useMutation<
    UploadReceiptResponse,
    Error,
    {
      file: File
      initial: { budget_id: string; description: string; notes: string }
      onProgress?: (p: number) => void
    }
  >({
    mutationFn: ({ file, initial, onProgress }) =>
      uploadReceipt(file, initial, onProgress, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receipts"] })
    },
  })
}

/** Confirms a receipt and creates an expense. */
export function useConfirmReceipt(csrfToken: string) {
  const queryClient = useQueryClient()

  return useMutation<
    { receipt_id: string; transaction_id: string; message: string },
    Error,
    { id: string; data: ConfirmReceiptRequest }
  >({
    mutationFn: ({ id, data }) => confirmReceipt(id, data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receipts"] })
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Discards a receipt (user rejected the extraction). */
export function useDiscardReceipt(csrfToken: string) {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) => discardReceipt(id, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receipts"] })
    },
  })
}

/** Re-triggers OCR processing for a receipt whose extraction failed. */
export function useProcessReceipt(csrfToken: string) {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) => processReceipt(id, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receipts"] })
    },
  })
}

/** Downloads the original receipt file. */
export function useDownloadReceipt() {
  return useMutation<Blob, Error, string>({
    mutationFn: (id) => downloadReceipt(id),
  })
}

/** Queries form options (budgets, categories, merchants) for the receipt review form. */
export function useReceiptFormOptions() {
  return useQuery<ReceiptFormOptions>({
    queryKey: ["receipts", "form-options"],
    queryFn: ({ signal }) => getReceiptFormOptions(signal),
  })
}