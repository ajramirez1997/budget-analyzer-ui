import { useCallback, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DateField } from "@/components/ui/date-field"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CategoryIcon } from "@/components/shared/category-icon"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import {
  useConfirmReceipt,
  useDiscardReceipt,
  useProcessReceipt,
  useReceiptFormOptions,
  useReceipt,
} from "@/features/receipts/hooks/use-receipts"
import { useItemPriceHistories } from "@/features/transactions/hooks/use-item-price-histories"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import { formatCalendarDate, formatMoney } from "@/lib/format"
import { PAYMENT_METHODS } from "@/lib/payment-methods"
import { RECEIPT_STAGES, receiptStage } from "@/features/receipts/lib/receipt-status"
import {
  mapPaymentMethod,
  matchCategory,
  synthesizeItem,
} from "@/features/receipts/lib/receipt-extraction"
import type {
  BudgetOption,
  CategoryOption,
  MerchantOption,
  Receipt,
  ReceiptStage,
} from "@/features/receipts/types/receipt-types"

type ReviewItem = { name: string; quantity: string; unit_price: string }

type ReviewFormData = {
  budget_id: string
  budget_category_id: string
  merchant_name: string
  description: string
  amount: string
  transaction_date: string
  payment_method: string
  notes: string
  items: ReviewItem[]
}

// Rounds through cents to avoid floating-point drift when summing line totals.
const itemTotalInCents = (item: ReviewItem) => {
  const total = Number(item.quantity) * Number(item.unit_price)

  return Number.isFinite(total) ? Math.round(total * 100) : 0
}

// Key for price history: whitespace-collapsed, lowercased names — the same
// rule the manual expense form and the price-history endpoint use.
const normalizeItemName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase()

const itemTotal = (item: ReviewItem) => itemTotalInCents(item) / 100

const itemsTotal = (items: ReviewItem[]) =>
  (items.reduce((total, item) => total + itemTotalInCents(item), 0) / 100).toFixed(2)

const formatFileSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

/**
 * Seeds the editable form from the receipt record: the uploader's own inputs
 * (stored server-side) are authoritative and never overwritten, and every
 * other field auto-fills from the AI/OCR extraction so the user only has to
 * confirm.
 */
function seedFormData(receipt: Receipt): ReviewFormData {
  const data = receipt.extracted_data
  const userDescription = receipt.user_description?.trim() ?? ""
  const total = data?.total ?? ""

  // When the receipt prints no item rows, synthesize one from the user's
  // description and the total so confirming stays a single review.
  const items =
    data?.items && data.items.length > 0
      ? data.items.map(({ name, quantity, unit_price }) => ({ name, quantity, unit_price }))
      : userDescription && total
        ? [synthesizeItem(userDescription, total)]
        : []

  return {
    budget_id: receipt.budget_id ?? "",
    budget_category_id: "",
    merchant_name: data?.merchant ?? "",
    // The user's description wins; old receipts fall back to the merchant.
    description: userDescription || data?.merchant || "",
    amount: total,
    // Required: when the scan missed the date the field starts empty so the
    // user fills it in instead of silently confirming a wrong default.
    transaction_date: data?.date ?? "",
    payment_method: mapPaymentMethod(data?.payment_method),
    notes: receipt.user_notes ?? "",
    items,
  }
}

/** Guards the hooks below: only mounts the review view with a real id. */
export function ReceiptReviewPage() {
  const { receiptId } = useParams<{ receiptId: string }>()

  if (!receiptId) {
    return (
      <ReviewPageShell stage={null}>
        <StatusCard
          tone="neutral"
          icon={<FileText className="size-6" aria-hidden="true" />}
          title="Receipt not found"
          description="The receipt you are looking for does not exist."
        >
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
        </StatusCard>
      </ReviewPageShell>
    )
  }

  return <ReceiptReview receiptId={receiptId} />
}

/** Shared page chrome: back link, title, and the pipeline-stage badge. */
function ReviewHeader({ stage }: { stage: ReceiptStage | null }) {
  const config = stage ? RECEIPT_STAGES[stage] : null

  return (
    <header className="grid gap-4">
      <Link
        to="/receipts"
        className="inline-flex w-fit items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to receipts
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            Check the scan against the original receipt
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">Review receipt</h1>
        </div>
        {config && (
          <Badge variant={config.variant} className="gap-1.5">
            <config.icon className="size-3" aria-hidden="true" />
            {config.label}
          </Badge>
        )}
      </div>
    </header>
  )
}

/** Standard page container wrapping every review view. */
function ReviewPageShell({ stage, children }: { stage: ReceiptStage | null; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
      <ReviewHeader stage={stage} />
      {children}
    </div>
  )
}

/** Centered card for the non-editable pipeline states. */
function StatusCard({
  tone,
  icon,
  title,
  description,
  children,
}: {
  tone: "neutral" | "success" | "destructive"
  icon: React.ReactNode
  title: string
  description: React.ReactNode
  children?: React.ReactNode
}) {
  const toneClasses = {
    neutral: "bg-muted text-muted-foreground",
    success: "bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-400",
    destructive: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
  }[tone]

  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-12 text-center">
        <span className={`flex size-12 items-center justify-center rounded-xl ${toneClasses}`}>
          {icon}
        </span>
        <div className="grid gap-1.5">
          <p className="text-lg font-semibold tracking-tight">{title}</p>
          <div className="text-sm text-muted-foreground">{description}</div>
        </div>
        {children && <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>}
      </CardContent>
    </Card>
  )
}

function ReceiptReview({ receiptId }: { receiptId: string }) {
  const csrfToken = useCsrfToken()
  const { data: receipt, isLoading, error: receiptError } = useReceipt(
    receiptId,
    // Keep the page live while OCR is queued or running; stop once it settles.
    (query) => {
      const status = query.state.data?.status
      return status === "pending" || status === "processing" ? 3000 : false
    },
  )
  const { data: formOptions } = useReceiptFormOptions()
  const retryMutation = useProcessReceipt(csrfToken)

  const stage = receipt ? receiptStage(receipt.status) : null

  // Overrides so the view switches the moment an action lands, without
  // waiting for the receipt detail to refetch.
  const [confirmedTransactionId, setConfirmedTransactionId] = useState<string | null>(null)
  const [justDiscarded, setJustDiscarded] = useState(false)
  // Third tier of the failover chain: when every AI provider fails, the user
  // reads the receipt themselves in the review form.
  const [manualEntry, setManualEntry] = useState(false)

  const budgets = useMemo(() => formOptions?.budgets ?? [], [formOptions?.budgets])
  const categories = useMemo(() => formOptions?.categories ?? [], [formOptions?.categories])
  const merchants = useMemo(() => formOptions?.merchants ?? [], [formOptions?.merchants])

  const handleRetry = async () => {
    try {
      await retryMutation.mutateAsync(receiptId)
      // The receipt status flips to "processing"; the polling query picks it up.
    } catch {
      // The retry error is surfaced below.
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (receiptError || !receipt) {
    return (
      <ReviewPageShell stage={null}>
        <StatusCard
          tone="neutral"
          icon={<FileText className="size-6" aria-hidden="true" />}
          title="Receipt not found"
          description={
            receiptError instanceof Error ? receiptError.message : "This receipt may have been deleted."
          }
        >
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
        </StatusCard>
      </ReviewPageShell>
    )
  }

  if (justDiscarded || stage === "discarded") {
    return (
      <ReviewPageShell stage="discarded">
        <StatusCard
          tone="neutral"
          icon={<Trash2 className="size-6" aria-hidden="true" />}
          title="Receipt discarded"
          description={`"${receipt.original_filename}" was discarded and no expense was created.`}
        >
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
        </StatusCard>
      </ReviewPageShell>
    )
  }

  if (confirmedTransactionId || stage === "confirmed") {
    return (
      <ReviewPageShell stage="confirmed">
        <StatusCard
          tone="success"
          icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
          title="Receipt confirmed"
          description="An expense was created from this receipt and added to your budget."
        >
          <Button asChild>
            <Link to="/transactions">View expense</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
        </StatusCard>
      </ReviewPageShell>
    )
  }

  if (stage === "processing") {
    return (
      <ReviewPageShell stage="processing">
        <StatusCard
          tone="neutral"
          icon={<Loader2 className="size-6 animate-spin" aria-hidden="true" />}
          title="Extracting receipt details"
          description={
            <>
              We are reading <span className="font-medium text-foreground">{receipt.original_filename}</span>.
              This usually takes a few seconds — the page updates automatically.
            </>
          }
        >
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
        </StatusCard>
      </ReviewPageShell>
    )
  }

  if (stage === "failed" && !manualEntry) {
    return (
      <ReviewPageShell stage="failed">
        <StatusCard
          tone="destructive"
          icon={<AlertCircle className="size-6" aria-hidden="true" />}
          title="Processing failed"
          description={
            receipt.error_message
              ? <>
                  We could not extract this receipt:{" "}
                  <span className="font-medium text-foreground">{receipt.error_message}</span>{" "}
                  Try again, or enter the details yourself.
                </>
              : "We could not extract this receipt. Try again, or enter the details yourself."
          }
        >
          <Button type="button" onClick={() => void handleRetry()} disabled={retryMutation.isPending}>
            {retryMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {retryMutation.isPending ? "Starting..." : "Try again"}
          </Button>
          <Button type="button" variant="outline" onClick={() => setManualEntry(true)}>
            <Pencil aria-hidden="true" />
            Enter manually
          </Button>
          <Button asChild variant="outline">
            <Link to="/receipts">Back to receipts</Link>
          </Button>
          {retryMutation.isError && (
            <p role="alert" className="w-full text-sm text-destructive">
              {retryMutation.error instanceof Error
                ? retryMutation.error.message
                : "Could not start processing. Please try again."}
            </p>
          )}
        </StatusCard>
      </ReviewPageShell>
    )
  }

  // stage === "review": the editable confirmation form. Also reachable from
  // the failed state through "Enter manually" (third tier of the failover).
  return (
    <ReceiptReviewForm
      key={receipt.id}
      receipt={receipt}
      budgets={budgets}
      categories={categories}
      merchants={merchants}
      onConfirmed={(transactionId) => setConfirmedTransactionId(transactionId)}
      onDiscarded={() => setJustDiscarded(true)}
    />
  )
}

interface ReceiptReviewFormProps {
  receipt: Receipt
  budgets: BudgetOption[]
  categories: CategoryOption[]
  merchants: MerchantOption[]
  onConfirmed: (transactionId: string) => void
  onDiscarded: () => void
}

/**
 * The receipt review form, mirroring the add-expense page: details and item
 * cards on the left, the receipt preview and the expense total on the right.
 * Follows the same payload rule — when item rows exist they own the total and
 * `amount` is omitted.
 */
function ReceiptReviewForm({
  receipt,
  budgets,
  categories,
  merchants,
  onConfirmed,
  onDiscarded,
}: ReceiptReviewFormProps) {
  const csrfToken = useCsrfToken()
  const confirmMutation = useConfirmReceipt(csrfToken)
  const discardMutation = useDiscardReceipt(csrfToken)

  const [formData, setFormData] = useState<ReviewFormData>(() => seedFormData(receipt))
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [duplicateBlocked, setDuplicateBlocked] = useState(false)

  // Prior prices for the scanned items (same source the manual form uses) —
  // catches OCR misreads and real price hikes before confirming.
  const itemNames = useMemo(
    () => formData.items.map((item) => normalizeItemName(item.name)),
    [formData.items],
  )
  const { histories } = useItemPriceHistories(itemNames)

  const errorFor = (field: string) => fieldErrors[field]?.[0]

  // Selected budget drives the currency, like the add-expense form. The
  // uploader's stored budget always wins; the first budget is only a fallback.
  const selectedBudget = useMemo(
    () =>
      budgets.find((budget) => budget.id === formData.budget_id) ??
      budgets.find((budget) => budget.id === receipt.budget_id) ??
      budgets[0],
    [budgets, formData.budget_id, receipt.budget_id],
  )
  const budgetId = selectedBudget?.id ?? ""
  // The AI's category suggestion (matched against the user's real categories)
  // auto-selects until the user picks one themselves.
  const selectedCategory = useMemo(() => {
    if (formData.budget_category_id) {
      return categories.find((category) => category.id === formData.budget_category_id)
    }
    return (
      matchCategory(receipt.extracted_data?.category_suggestion, categories) ?? categories[0]
    )
  }, [categories, formData.budget_category_id, receipt.extracted_data?.category_suggestion])
  const categoryId = selectedCategory?.id ?? ""
  const currency = selectedBudget?.currency ?? "PHP"

  // When items exist they define the total; otherwise the entered amount does.
  const total = formData.items.length > 0 ? itemsTotal(formData.items) : formData.amount || "0.00"

  // Replaces the item list and recomputes the amount, since items own the
  // total; removing the last row falls back to the scanned receipt total.
  const updateItems = (items: ReviewItem[]) => {
    setFormData((current) => ({
      ...current,
      items,
      amount: items.length > 0 ? itemsTotal(items) : receipt.extracted_data?.total ?? "",
    }))
  }

  // Sends amount XOR items per the API contract; field errors from the 422
  // envelope are mapped back onto the form (dot-notation item keys included).
  const submitForm = async (force = false) => {
    setFormError("")
    setFieldErrors({})
    setDuplicateBlocked(false)

    // Purchase date is required: never guess it on the user's behalf.
    if (!formData.transaction_date) {
      setFieldErrors((current) => ({
        ...current,
        transaction_date: ["Purchase date is required"],
      }))
      setFormError("Please choose the purchase date.")
      document.getElementById("date")?.focus()
      return
    }

    const payload = {
      merchant_name: formData.merchant_name.trim() || undefined,
      description: formData.description,
      amount: formData.items.length > 0 ? undefined : formData.amount,
      transaction_date: formData.transaction_date,
      payment_method: formData.payment_method,
      notes: formData.notes,
      budget_id: budgetId,
      budget_category_id: categoryId,
      items: formData.items.length > 0 ? formData.items : undefined,
      ...(force ? { force: true } : {}),
    }

    try {
      const result = await confirmMutation.mutateAsync({ id: receipt.id, data: payload })
      onConfirmed(result.transaction_id)
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors)

        const receiptMessage = error.fieldErrors["receipt"]?.[0]
        if (receiptMessage) {
          setFormError(receiptMessage)
          // The backend rejects a likely double-confirm; offer an explicit override.
          if (/already recorded this receipt/i.test(receiptMessage)) setDuplicateBlocked(true)
          return
        }

        if (Object.keys(error.fieldErrors).length > 0) {
          setFormError("Please fix the highlighted fields and try again.")
          return
        }
      }

      setFormError(error instanceof Error ? error.message : "Unable to confirm this receipt.")
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitForm(false)
  }

  const handleDiscard = async () => {
    try {
      await discardMutation.mutateAsync(receipt.id)
      onDiscarded()
    } catch {
      // The discard error is surfaced by the mutation state below.
    }
  }

  const isSaving = confirmMutation.isPending
  const isDiscarding = discardMutation.isPending
  const canSubmit = !isSaving && budgets.length > 0 && categories.length > 0

  // Low-confidence fields carry a subtle amber marker — guidance, not a blocker.
  const isLowConfidence = useCallback(
    (field: string) => {
      const value = receipt.extracted_data?.confidence?.[field]
      return typeof value === "number" && value < 0.6
    },
    [receipt.extracted_data?.confidence],
  )

  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/+$/, "")
  const previewUrl = `${apiBaseUrl}/receipts/${receipt.id}/preview`
  const isPdf = receipt.mime_type === "application/pdf"

  return (
    <ReviewPageShell stage="review">
      {budgets.length === 0 && (
        <Card>
          <CardContent className="flex flex-col gap-2 py-6">
            <p className="font-medium">Create a budget first</p>
            <p className="text-sm text-muted-foreground">
              An expense needs a monthly budget before it can be saved.
            </p>
            <Button asChild variant="outline" size="sm" className="w-fit">
              <Link to="/dashboard">Set up a budget</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {budgets.length > 0 && categories.length === 0 && (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Create or activate an expense category before recording a transaction.
          </CardContent>
        </Card>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6"
      >
        <div className="grid min-w-0 gap-5">
          <Card className="gap-0 py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
              <CardTitle className="text-base">Expense details</CardTitle>
              <CardDescription>
                Confirm the budget and correct anything the scan got wrong.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="budget-select">Budget</Label>
                  <Select
                    value={budgetId}
                    onValueChange={(value) =>
                      setFormData((current) => ({ ...current, budget_id: value }))
                    }
                  >
                    <SelectTrigger id="budget-select" className="w-full">
                      <SelectValue placeholder="Select a budget" />
                    </SelectTrigger>
                    <SelectContent>
                      {budgets.map((budget) => (
                        <SelectItem key={budget.id} value={budget.id}>
                          {budget.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("budget_id") && (
                    <p className="text-sm text-red-600">{errorFor("budget_id")}</p>
                  )}
                </div>
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="category-select">Category</Label>
                  <Select
                    value={categoryId}
                    onValueChange={(value) =>
                      setFormData((current) => ({
                        ...current,
                        budget_category_id: value,
                      }))
                    }
                  >
                    <SelectTrigger id="category-select" className="w-full">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <span className="flex items-center gap-2">
                            <CategoryIcon name={category.icon} className="size-4" />
                            {category.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("budget_category_id") && (
                    <p className="text-sm text-red-600">{errorFor("budget_category_id")}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 content-start gap-1">
                  <Label htmlFor="description" className="h-4">
                    Expense description
                  </Label>
                  <Input
                    id="description"
                    maxLength={255}
                    placeholder="e.g. Weekly groceries"
                    value={formData.description}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(errorFor("description"))}
                  />
                  {errorFor("description") && (
                    <p className="text-sm text-red-600">{errorFor("description")}</p>
                  )}
                </div>
                <div className="grid min-w-0 content-start gap-1">
                  <Label htmlFor="merchant" className="h-4">
                    Merchant <CheckMarker show={isLowConfidence("merchant")} />
                  </Label>
                  <Input
                    id="merchant"
                    maxLength={255}
                    list="merchant-suggestions"
                    autoComplete="off"
                    placeholder="Type or choose a merchant"
                    value={formData.merchant_name}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        merchant_name: event.target.value,
                      }))
                    }
                  />
                  <datalist id="merchant-suggestions">
                    {merchants.map((merchant) => (
                      <option key={merchant.id} value={merchant.name} />
                    ))}
                  </datalist>
                  <p className="text-xs text-muted-foreground">
                    New names are saved as your private suggestions.
                  </p>
                  {errorFor("merchant_name") && (
                    <p className="text-sm text-red-600">{errorFor("merchant_name")}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="date">
                    Purchase date <CheckMarker show={isLowConfidence("date")} />
                  </Label>
                  <DateField
                    id="date"
                    value={formData.transaction_date}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        transaction_date: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(errorFor("transaction_date"))}
                  />
                  {errorFor("transaction_date") && (
                    <p className="text-sm text-red-600">{errorFor("transaction_date")}</p>
                  )}
                </div>
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="payment-select">Payment method</Label>
                  <Select
                    value={formData.payment_method}
                    onValueChange={(value) =>
                      setFormData((current) => ({
                        ...current,
                        payment_method: value,
                      }))
                    }
                  >
                    <SelectTrigger id="payment-select" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errorFor("payment_method") && (
                    <p className="text-sm text-red-600">{errorFor("payment_method")}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  rows={3}
                  maxLength={2000}
                  placeholder="Optional details"
                  value={formData.notes}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  aria-invalid={Boolean(errorFor("notes"))}
                />
                {errorFor("notes") && (
                  <p className="text-sm text-red-600">{errorFor("notes")}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 py-0">
            <CardHeader className="flex flex-col gap-4 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="grid gap-0">
                <CardTitle className="text-base">Purchase items</CardTitle>
                <CardDescription>
                  Correct the line items the scan extracted, or add your own.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full shrink-0 sm:w-auto"
                onClick={() =>
                  updateItems([...formData.items, { name: "", quantity: "1", unit_price: "" }])
                }
              >
                <Plus aria-hidden="true" />
                Add item
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:p-6">
              {formData.items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-center">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <ReceiptText className="size-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium">No item details extracted</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Item breakdown is optional. Add products to compare their prices between
                    visits, or confirm with the total only.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {formData.items.map((item, index) => (
                    <ReviewItemFields
                      key={index}
                      item={item}
                      index={index}
                      currency={currency}
                      history={histories[normalizeItemName(item.name)] ?? []}
                      errorFor={(field) => errorFor(`items.${index}.${field}`)}
                      onChange={(next) =>
                        updateItems(
                          formData.items.map((current, itemIndex) =>
                            itemIndex === index ? next : current,
                          ),
                        )
                      }
                      onRemove={() =>
                        updateItems(formData.items.filter((_, itemIndex) => itemIndex !== index))
                      }
                    />
                  ))}
                </div>
              )}
              {errorFor("items") && (
                <p className="text-sm text-red-600">{errorFor("items")}</p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="grid min-w-0 gap-4">
          {/* Receipt preview with a larger-view dialog */}
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4">
              <CardTitle className="text-base">Receipt</CardTitle>
              <CardDescription className="truncate">
                {receipt.original_filename}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {isPdf ? (
                <div className="bg-muted/50 p-4">
                  <object
                    data={previewUrl}
                    type="application/pdf"
                    className="h-64 w-full sm:h-72"
                    title={receipt.original_filename}
                  >
                    <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
                      <FileText className="size-8" aria-hidden="true" />
                      <p className="text-sm">PDF preview is not available in this browser</p>
                    </div>
                  </object>
                </div>
              ) : (
                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="block w-full cursor-zoom-in bg-muted/50 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                      aria-label="View receipt larger"
                    >
                      <ReceiptImage
                        previewUrl={previewUrl}
                        filename={receipt.original_filename}
                        className="h-64 w-full object-contain sm:h-72"
                      />
                    </button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl">
                    <DialogTitle className="sr-only">Receipt preview</DialogTitle>
                    <DialogDescription className="sr-only">
                      Larger view of {receipt.original_filename}
                    </DialogDescription>
                    <ReceiptImage
                      previewUrl={previewUrl}
                      filename={receipt.original_filename}
                      className="max-h-[78vh] w-full object-contain"
                    />
                  </DialogContent>
                </Dialog>
              )}
              <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                <span>
                  {isPdf ? "PDF" : "Image"} · {formatFileSize(receipt.file_size_bytes)}
                </span>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-sm font-medium underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Open original
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Expense total + actions, mirroring the add-expense sidebar */}
          <Card className="gap-0 py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4">
              <CardTitle className="text-base">Expense total</CardTitle>
              <CardDescription>
                {formData.items.length > 0
                  ? "Calculated from the receipt items"
                  : "Enter the total from the receipt"}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-5">
              {formData.items.length > 0 ? (
                <div className="grid gap-1">
                  <p className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatMoney(total, currency)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formData.items.length}{" "}
                    {formData.items.length === 1 ? "item" : "items"} ·{" "}
                    {selectedBudget?.name ?? "No budget selected"}
                  </p>
                </div>
              ) : (
                <div className="grid gap-1">
                  <Label htmlFor="amount">
                    Total amount <CheckMarker show={isLowConfidence("total")} />
                  </Label>
                  <Input
                    id="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        amount: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(errorFor("amount"))}
                  />
                  {errorFor("amount") && (
                    <p className="text-sm text-red-600">{errorFor("amount")}</p>
                  )}
                </div>
              )}
              {formData.items.length > 0 && (
                <div className="grid gap-2 border-t border-border pt-3">
                  {formData.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex min-w-0 items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate text-muted-foreground">
                        {item.name || `Item ${index + 1}`} × {item.quantity || 0}
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatMoney(itemTotal(item), currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {formError && (
                <div className="grid gap-2">
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                  {duplicateBlocked && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-fit"
                      onClick={() => void submitForm(true)}
                      disabled={isSaving}
                    >
                      {isSaving && (
                        <span
                          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                          aria-hidden="true"
                        />
                      )}
                      Save anyway
                    </Button>
                  )}
                </div>
              )}
              <div className="grid gap-2 border-t border-border pt-4">
                <Button type="submit" className="w-full" disabled={!canSubmit}>
                  {isSaving && (
                    <span
                      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                      aria-hidden="true"
                    />
                  )}
                  Confirm expense
                </Button>
                <Button asChild type="button" variant="outline" className="w-full">
                  <Link to="/receipts">Back to receipts</Link>
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full text-muted-foreground hover:text-destructive"
                      disabled={isDiscarding || isSaving}
                    >
                      <Trash2 aria-hidden="true" />
                      Discard receipt
                    </Button>
                  }
                  icon={<Trash2 className="size-5" aria-hidden="true" />}
                  title="Discard this receipt?"
                  description={`"${receipt.original_filename}" will be discarded and no expense will be created.`}
                  confirmLabel="Discard"
                  onConfirm={() => void handleDiscard()}
                  loading={isDiscarding}
                />
              </div>
            </CardContent>
          </Card>

          <p className="px-1 text-xs leading-relaxed text-muted-foreground">
            Confirming records the expense and links it to this receipt, which is kept in your
            account for reference.
          </p>
        </aside>
      </form>
    </ReviewPageShell>
  )
}

/**
 * Fieldset for one receipt item, matching the add-expense item layout.
 * Quantities are whole units — the API rejects decimal quantities.
 */
function ReviewItemFields({
  item,
  index,
  currency,
  history,
  errorFor,
  onChange,
  onRemove,
}: {
  item: ReviewItem
  index: number
  currency: string
  history: Array<{
    merchant_name: string | null
    unit_price: string
    transaction_date: string
  }>
  errorFor: (field: "name" | "quantity" | "unit_price") => string | undefined
  onChange: (item: ReviewItem) => void
  onRemove: () => void
}) {
  return (
    <fieldset className="grid min-w-0 gap-3 rounded-lg border border-border p-3 sm:p-4">
      <legend className="sr-only">Item {index + 1}</legend>
      <div className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-[minmax(0,1fr)_7rem_9rem_auto] md:items-end">
        <div className="col-span-2 grid min-w-0 gap-2 md:col-span-1">
          <Label htmlFor={`item-${index}-name`}>Item name</Label>
          <Input
            id={`item-${index}-name`}
            maxLength={255}
            placeholder="e.g. Eggs"
            value={item.name}
            onChange={(event) => onChange({ ...item, name: event.target.value })}
            aria-invalid={Boolean(errorFor("name"))}
          />
          {errorFor("name") && (
            <p className="text-sm text-red-600">{errorFor("name")}</p>
          )}
        </div>
        <div className="grid min-w-0 gap-2">
          <Label htmlFor={`item-${index}-quantity`}>Quantity</Label>
          {/* Whole units only: the API rejects decimal quantities (min 1, max 10000). */}
          <Input
            id={`item-${index}-quantity`}
            type="number"
            min="1"
            max="10000"
            step="1"
            value={item.quantity}
            onChange={(event) => onChange({ ...item, quantity: event.target.value })}
            aria-invalid={Boolean(errorFor("quantity"))}
          />
          {errorFor("quantity") && (
            <p className="text-sm text-red-600">{errorFor("quantity")}</p>
          )}
        </div>
        <div className="grid min-w-0 gap-2">
          <Label htmlFor={`item-${index}-price`}>Unit price</Label>
          <Input
            id={`item-${index}-price`}
            type="number"
            min="0.01"
            max="9999999.99"
            step="0.01"
            value={item.unit_price}
            onChange={(event) => onChange({ ...item, unit_price: event.target.value })}
            aria-invalid={Boolean(errorFor("unit_price"))}
          />
          {errorFor("unit_price") && (
            <p className="text-sm text-red-600">{errorFor("unit_price")}</p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="col-span-2 ml-auto text-muted-foreground hover:text-destructive md:col-span-1"
          onClick={onRemove}
          aria-label={`Remove ${item.name || `item ${index + 1}`}`}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div className="grid gap-2 border-t border-border pt-3 text-xs">
        <p className="text-right font-medium text-muted-foreground">
          Line total: {formatMoney(itemTotal(item), currency)}
        </p>
        {history.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {history.slice(0, 3).map((entry, historyIndex) => (
              <span
                key={`${entry.merchant_name ?? "merchant"}-${historyIndex}`}
                className="rounded-md border border-border bg-muted/40 px-2 py-1"
              >
                {entry.merchant_name ?? "Unspecified merchant"}:{" "}
                {formatMoney(entry.unit_price, currency)}{" "}
                <span className="text-muted-foreground">
                  · {formatCalendarDate(entry.transaction_date)}
                </span>
              </span>
            ))}
            <span className="self-center text-muted-foreground">
              — check the scanned price against these
            </span>
          </div>
        )}
      </div>
    </fieldset>
  )
}

/** Amber "check this" marker for fields the AI was unsure about. */
function CheckMarker({ show }: { show: boolean }) {
  if (!show) {
    return null
  }
  return (
    <span
      className="inline-block size-2 shrink-0 rounded-full bg-amber-400"
      role="img"
      aria-label="AI was unsure about this value — double-check it"
      title="AI was unsure about this value — double-check it"
    />
  )
}

/** Receipt image preview with a graceful failure fallback. */
function ReceiptImage({
  previewUrl,
  filename,
  className,
}: {
  previewUrl: string
  filename: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground ${className}`}>
        <FileText className="size-8" aria-hidden="true" />
        <p className="text-sm">Unable to load the preview</p>
      </div>
    )
  }

  return (
    <img
      src={previewUrl}
      alt={`Uploaded receipt: ${filename}`}
      className={className}
      onError={() => setFailed(true)}
    />
  )
}