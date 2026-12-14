import { useState } from "react"
import { Link } from "react-router-dom"
import { ChevronDown, Pencil, Plus, ReceiptText, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CategoryIcon } from "@/components/shared/category-icon"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { useDeleteTransaction, useTransactions } from "@/features/transactions/hooks/use-transactions"
import { ExportDialog } from "@/features/transactions/components/export-dialog"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { formatCalendarDate, formatMoney } from "@/lib/format"

const PAGE_SIZE = 20

/**
 * Renders the paginated expense history with expandable item breakdowns,
 * edit/delete actions, and retry states for load failures.
 */
export function TransactionsPage() {
  const csrfToken = useCsrfToken()
  const [page, setPage] = useState(1)
  const [expandedTransactions, setExpandedTransactions] = useState<Set<string>>(
    () => new Set(),
  )

  const { data, isLoading, error, refetch } = useTransactions({ page, page_size: PAGE_SIZE })
  const deleteTransaction = useDeleteTransaction(csrfToken)

  const transactions = data?.data ?? []
  const meta = data?.meta
  const total = meta?.total_items ?? 0
  const totalPages = meta?.total_pages ?? 1

  // Tracks which rows show their item breakdown, independent per transaction.
  const toggleExpanded = (transactionId: string) => {
    setExpandedTransactions((expanded) => {
      const next = new Set(expanded)
      if (next.has(transactionId)) {
        next.delete(transactionId)
      } else {
        next.add(transactionId)
      }

      return next
    })
  }

  // Deletes after the confirm dialog; mutation errors render in the alert
  // above the list.
  const remove = (transactionId: string) => {
    void deleteTransaction.mutateAsync(transactionId).catch(() => {
      // The mutation error is rendered below the list.
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:gap-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-0.5">
          <h1 className="text-3xl font-semibold tracking-tight">Transactions</h1>
          <p className="text-sm font-medium text-muted-foreground">
            Keep every purchase accounted for
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <ExportDialog />
          <Button asChild className="w-full sm:w-auto">
            <Link to="/transactions/new">
              <Plus aria-hidden="true" />
              Add expense
            </Link>
          </Button>
        </div>
      </header>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="gap-0.5 border-b border-border px-5 py-4 sm:px-6">
          <CardTitle className="text-base">Transaction history</CardTitle>
          <CardDescription>
            {total === 1
              ? "1 recorded expense"
              : `${total.toLocaleString()} recorded expenses`}
          </CardDescription>
        </CardHeader>
        {deleteTransaction.isError && (
          <p
            role="alert"
            className="border-b border-border px-5 py-3 text-sm text-destructive sm:px-6"
          >
            {deleteTransaction.error instanceof Error
              ? deleteTransaction.error.message
              : "Unable to delete the expense."}
          </p>
        )}
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-center sm:py-12">
              <span className="flex size-12 animate-pulse items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <ReceiptText className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground">Loading your expenses...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-center sm:py-12">
              <p className="font-medium">Unable to load your transactions</p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "Please try again."}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-center sm:py-12">
              <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <ReceiptText className="size-5" aria-hidden="true" />
              </span>
              <div className="grid gap-1">
                <p className="font-medium">No transactions yet</p>
                <p className="text-sm text-muted-foreground">
                  Add your first expense to start tracking spending and item prices.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/transactions/new">
                  <Plus aria-hidden="true" />
                  Add an expense
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {transactions.map((transaction) => {
                const isExpanded = expandedTransactions.has(transaction.id)
                const currency = transaction.budget?.currency ?? "PHP"

                return (
                  <li
                    key={transaction.id}
                    className="px-4 py-3 transition-colors hover:bg-muted/40 sm:px-6"
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        onClick={() => toggleExpanded(transaction.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`transaction-details-${transaction.id}`}
                        aria-label={`${isExpanded ? "Hide" : "Show"} details for ${transaction.description}`}
                      >
                        <ChevronDown
                          className={`size-4 shrink-0 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                        <span
                          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"
                          style={{ color: transaction.category?.color ?? "currentColor" }}
                          aria-hidden="true"
                        >
                          <CategoryIcon
                            name={transaction.category?.icon ?? "tag"}
                            className="size-4"
                          />
                        </span>
                        <span className="grid min-w-0 flex-1 gap-0">
                          <span className="truncate font-medium">{transaction.description}</span>
                          <span className="truncate text-sm text-muted-foreground">
                            {transaction.budget?.name}
                            {" · "}
                            {transaction.category?.name ?? "Uncategorized"}
                            {" · "}
                            {formatCalendarDate(transaction.transaction_date)}
                          </span>
                        </span>
                        <span className="text-sm font-semibold whitespace-nowrap text-rose-600 tabular-nums sm:text-base dark:text-rose-400">
                          -{formatMoney(transaction.amount, currency)}
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <Button
                          asChild
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <Link
                            to={`/transactions/${transaction.id}/edit`}
                            aria-label={`Edit ${transaction.description}`}
                          >
                            <Pencil aria-hidden="true" />
                          </Link>
                        </Button>
                        <ConfirmDialog
                          trigger={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                              aria-label={`Delete ${transaction.description}`}
                              disabled={deleteTransaction.isPending}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          }
                          title="Delete this expense?"
                          description={`"${transaction.description}" will be permanently removed. This cannot be undone.`}
                          confirmLabel="Delete"
                          onConfirm={() => remove(transaction.id)}
                          loading={deleteTransaction.isPending}
                        />
                      </div>
                    </div>
                    {isExpanded && (
                      <div
                        id={`transaction-details-${transaction.id}`}
                        className="mt-3 grid gap-2 border-t border-border pt-3 text-sm sm:pl-7"
                      >
                        <span className="truncate text-sm text-muted-foreground">
                          {transaction.merchant_name ?? "Uncategorized"}
                          {" · "}
                          {transaction.payment_method}
                        </span>
                        {transaction.items && transaction.items.length > 0 ? (
                          <ul className="grid gap-2">
                            {transaction.items.map((item) => (
                              <li
                                key={item.id}
                                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"
                              >
                                <span className="min-w-0">
                                  <span className="font-medium">{item.name}</span>
                                  <span className="text-muted-foreground">
                                    {" "}
                                    × {item.quantity} @ {formatMoney(item.unit_price, currency)}
                                  </span>
                                </span>
                                <span className="font-medium whitespace-nowrap tabular-nums">
                                  {formatMoney(item.line_total, currency)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-muted-foreground">No item details recorded.</p>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
        {!isLoading && !error && totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm text-muted-foreground">
              Showing {meta?.from ?? 0}–{meta?.to ?? 0} of {total}
            </p>
            <nav aria-label="Transaction pages" className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <Button
                    key={pageNumber}
                    type="button"
                    size="sm"
                    variant={pageNumber === page ? "default" : "outline"}
                    aria-current={pageNumber === page ? "page" : undefined}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </Button>
                ),
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Next
              </Button>
            </nav>
          </div>
        )}
      </Card>
    </div>
  )
}
