import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getFormOptions,
  type TransactionFilters,
} from "@/features/transactions/api/transaction-api"
import type {
  Transaction,
  FormOptions,
  CreateTransactionRequest,
  UpdateTransactionRequest,
} from "@/features/transactions/types/transaction-types"

/** Queries one page of transactions; the page/size are part of the cache key. */
export function useTransactions(params?: TransactionFilters) {
  return useQuery({
    queryKey: ["transactions", "list", params?.page ?? 1, params?.page_size ?? 20],
    queryFn: ({ signal }) => getTransactions(params, signal),
  })
}

/** Queries one transaction with its items; disabled until an id is available. */
export function useTransaction(id: string) {
  return useQuery<Transaction>({
    queryKey: ["transactions", "detail", id],
    queryFn: ({ signal }) => getTransaction(id, signal),
    enabled: !!id,
  })
}

/** Creates an expense; invalidates transaction lists and the dashboard aggregate. */
export function useCreateTransaction(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation<Transaction, Error, CreateTransactionRequest>({
    mutationFn: (data) => createTransaction(data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Updates an expense; invalidates transaction lists and the dashboard aggregate. */
export function useUpdateTransaction(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation<Transaction, Error, { id: string; data: UpdateTransactionRequest }>({
    mutationFn: ({ id, data }) => updateTransaction(id, data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Deletes an expense; invalidates transaction lists and the dashboard aggregate. */
export function useDeleteTransaction(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation<void, Error, string>({
    mutationFn: (id) => deleteTransaction(id, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Queries the budgets/categories/merchants offered by the expense form. */
export function useFormOptions() {
  return useQuery<FormOptions>({
    queryKey: ["transactions", "form-options"],
    queryFn: ({ signal }) => getFormOptions(signal),
  })
}
