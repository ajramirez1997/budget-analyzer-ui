import { useState } from "react"
import { Link } from "react-router-dom"
import { FileText, Image, Plus, ReceiptText, RefreshCw, Search, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import {
  useReceipts,
  useDiscardReceipt,
  useProcessReceipt,
} from "@/features/receipts/hooks/use-receipts"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { formatCalendarDate, formatMoney } from "@/lib/format"
import { RECEIPT_STAGES, RECEIPT_STAGE_ORDER, receiptStage } from "@/features/receipts/lib/receipt-status"
import type { Receipt, ReceiptStage } from "@/features/receipts/types/receipt-types"
import { useNavigate } from "react-router-dom"

const PAGE_SIZE = 20
const STATUS_TABS: { value: ReceiptStage | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...RECEIPT_STAGE_ORDER.map((stage) => ({ value: stage, label: RECEIPT_STAGES[stage].label })),
]

/** Copy for the empty state of each status filter. */
const EMPTY_STATE: Record<ReceiptStage, { title: string; description: string }> = {
  processing: {
    title: "Nothing is processing",
    description: "Receipts you upload appear here while the details are being extracted.",
  },
  review: {
    title: "No receipts waiting for review",
    description: "When processing finishes, receipts appear here for you to check and confirm.",
  },
  confirmed: {
    title: "No confirmed receipts yet",
    description: "Confirm a reviewed receipt to record it as an expense.",
  },
  discarded: {
    title: "No discarded receipts",
    description: "Receipts you discard without confirming are kept here.",
  },
  failed: {
    title: "No failed receipts",
    description: "If extraction fails, the receipt appears here so you can try again.",
  },
}

export function ReceiptsPage() {
  const csrfToken = useCsrfToken()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<ReceiptStage | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")

  const { data, isLoading, error, refetch } = useReceipts({
    page,
    page_size: PAGE_SIZE,
    status: statusFilter === "all" ? undefined : statusFilter,
  }, 5000)

  const discardMutation = useDiscardReceipt(csrfToken)
  const processMutation = useProcessReceipt(csrfToken)

  const receipts = data?.data ?? []
  const meta = data?.meta
  const total = meta?.total_items ?? 0
  const totalPages = meta?.total_pages ?? 1

  // Every row opens the review page; it renders a status-aware view
  // (processing, failed, confirmed, or the editable review form).
  const handleOpenReceipt = (receipt: Receipt) => {
    navigate(`/receipts/${receipt.id}/review`)
  }

  const handleDiscard = (receipt: Receipt) => {
    void discardMutation.mutateAsync(receipt.id).catch(() => {
      // Error handled by mutation state
    })
  }

  const handleRetry = (receipt: Receipt) => {
    void processMutation.mutateAsync(receipt.id).catch(() => {
      // Error handled by mutation state
    })
  }

  // Filter receipts by search query (client-side; at most one page of rows)
  const filteredReceipts = searchQuery.trim()
    ? receipts.filter((r) => {
        const query = searchQuery.toLowerCase()
        return (
          r.original_filename.toLowerCase().includes(query) ||
          r.extracted_data?.merchant?.toLowerCase().includes(query) ||
          r.id.toLowerCase().includes(query)
        )
      })
    : receipts

  const actionError = discardMutation.isError
    ? discardMutation.error
    : processMutation.isError
      ? processMutation.error
      : null

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:gap-5 sm:p-6 lg:p-8">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 p-4 text-center sm:p-8">
        <p className="font-medium">Unable to load receipts</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    )
  }

  const emptyCopy = statusFilter === "all"
    ? { title: "No receipts yet", description: "Upload your first receipt to extract its details and confirm it as an expense." }
    : EMPTY_STATE[statusFilter]

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:gap-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-0.5">
          <h1 className="text-3xl font-semibold tracking-tight">Receipts</h1>
          <p className="text-sm font-medium text-muted-foreground">
            Upload a receipt, review what it extracted, then confirm it as an expense
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/receipts/upload">
            <Upload className="mr-2 size-4" />
            Upload Receipt
          </Link>
        </Button>
      </header>

      {/* Search & Status Tabs */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search receipts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                aria-label="Search receipts"
              />
            </div>
            <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v as ReceiptStage | "all"); setPage(1) }} className="w-full lg:w-auto">
              <TabsList className="grid w-full grid-cols-3 gap-1 lg:grid-cols-6">
                {STATUS_TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="text-xs py-1.5"
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* Receipts List */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="gap-0.5 border-b border-border px-5 py-4 sm:px-6">
          <CardTitle className="text-base">Receipts</CardTitle>
          <CardDescription>
            {total === 1 ? "1 receipt" : `${total.toLocaleString()} receipts`}
          </CardDescription>
        </CardHeader>
        {actionError && (
          <p role="alert" className="border-b border-border px-5 py-3 text-sm text-destructive sm:px-6">
            {actionError instanceof Error ? actionError.message : "The action could not be completed."}
          </p>
        )}
        <CardContent className="p-0">
          {filteredReceipts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-center sm:py-12">
              <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <ReceiptText className="size-5" />
              </span>
              <div className="grid gap-1">
                <p className="font-medium">{emptyCopy.title}</p>
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? `No receipts match "${searchQuery}".`
                    : emptyCopy.description}
                </p>
              </div>
              {!searchQuery && statusFilter === "all" && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/receipts/upload">
                    <Plus aria-hidden="true" />
                    Upload Receipt
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filteredReceipts.map((receipt: Receipt) => (
                <ReceiptRow
                  key={receipt.id}
                  receipt={receipt}
                  discardPending={discardMutation.isPending}
                  retryPending={processMutation.isPending}
                  onOpen={() => handleOpenReceipt(receipt)}
                  onDiscard={() => handleDiscard(receipt)}
                  onRetry={() => handleRetry(receipt)}
                />
              ))}
            </ul>
          )}

          {!isLoading && !error && totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-6">
              <p className="text-sm text-muted-foreground">
                Showing {meta?.from ?? 0}–{meta?.to ?? 0} of {total}
              </p>
              <nav aria-label="Receipt pages" className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
                  Page {page} of {totalPages}
                </span>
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
        </CardContent>
      </Card>
    </div>
  )
}

interface ReceiptRowProps {
  receipt: Receipt
  discardPending: boolean
  retryPending: boolean
  onOpen: () => void
  onDiscard: () => void
  onRetry: () => void
}

/** One list row: file icon, expense description, date/amount/budget meta, stage badge, and actions. */
function ReceiptRow({ receipt, discardPending, retryPending, onOpen, onDiscard, onRetry }: ReceiptRowProps) {
  const stage = receiptStage(receipt.status)
  const config = RECEIPT_STAGES[stage]
  const StageIcon = config.icon
  const isPdf = receipt.mime_type === "application/pdf"

  // The expense description is the primary label; the filename never shows.
  const title =
    receipt.user_description?.trim() ||
    receipt.extracted_data?.merchant?.trim() ||
    "Receipt"

  const dateValue = receipt.extracted_data?.date ?? receipt.uploaded_at
  const metaParts = [
    dateValue ? formatCalendarDate(dateValue.slice(0, 10)) : null,
    receipt.extracted_data?.total
      ? formatMoney(receipt.extracted_data.total, receipt.extracted_data.currency ?? "PHP")
      : null,
    receipt.budget_name ?? null,
  ].filter((part): part is string => Boolean(part))

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onOpen()
    }
  }

  return (
    <li
      className="cursor-pointer px-4 py-3 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:px-6"
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="link"
      aria-label={`Open receipt ${title}`}
    >
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
          {isPdf ? (
            <FileText className="size-5 text-muted-foreground" />
          ) : (
            <Image className="size-5 text-muted-foreground" />
          )}
        </span>
        <div className="grid min-w-0 flex-1 gap-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium">{title}</span>
            <Badge variant={config.variant} className="gap-1">
              <StageIcon
                className={stage === "processing" ? "size-3 animate-spin" : "size-3"}
                aria-hidden="true"
              />
              {config.label}
            </Badge>
          </div>
          {metaParts.length > 0 && (
            <span className="truncate text-sm text-muted-foreground">{metaParts.join(" · ")}</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {stage === "review" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpen}
              aria-label={`Review ${receipt.original_filename}`}
            >
              Review
            </Button>
          )}
          {stage === "failed" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={retryPending}
            >
              <RefreshCw className="size-3.5" />
              Try again
            </Button>
          )}
          {stage === "review" && (
            <ConfirmDialog
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Discard ${receipt.original_filename}`}
                  disabled={discardPending}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              }
              icon={<Trash2 className="size-5" aria-hidden="true" />}
              title="Discard this receipt?"
              description={`"${receipt.original_filename}" will be discarded without creating an expense.`}
              confirmLabel="Discard"
              onConfirm={onDiscard}
              loading={discardPending}
            />
          )}
        </div>
      </div>
    </li>
  )
}
