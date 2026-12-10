import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus, ReceiptText, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { CategoryIcon } from "@/components/shared/category-icon"
import {
  useCreateTransaction,
  useFormOptions,
  useTransaction,
  useUpdateTransaction,
} from "@/features/transactions/hooks/use-transactions"
import { useItemPriceHistories } from "@/features/transactions/hooks/use-item-price-histories"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import {
  formatCalendarDate,
  formatMoney,
  getLocalDateString,
} from "@/lib/format"
import type {
  FormOptions,
  Transaction,
  TransactionItemInput,
} from "@/features/transactions/types/transaction-types"

const PAYMENT_METHODS = [
  "Cash",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "E-wallet",
  "Other",
]

type TransactionFormState = {
  budget_id: string
  budget_category_id: string
  merchant_name: string
  description: string
  amount: string
  transaction_date: string
  payment_method: string
  notes: string
  items: TransactionItemInput[]
}

// Key for the item price history: whitespace-collapsed, lowercased names, so
// "Eggs " and "eggs" share history.
const normalizeItemName = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase()

// Rounds through cents to avoid floating-point drift when summing line totals.
const itemTotalInCents = (item: TransactionItemInput) => {
  const total = Number(item.quantity) * Number(item.unit_price)

  return Number.isFinite(total) ? Math.round(total * 100) : 0
}

const itemTotal = (item: TransactionItemInput) => itemTotalInCents(item) / 100

const itemsTotal = (items: TransactionItemInput[]) =>
  (items.reduce((total, item) => total + itemTotalInCents(item), 0) / 100).toFixed(2)

/** Blank form with today's date and "Cash" as the default payment method. */
function emptyFormState(): TransactionFormState {
  return {
    budget_id: "",
    budget_category_id: "",
    merchant_name: "",
    description: "",
    amount: "",
    transaction_date: getLocalDateString(),
    payment_method: "Cash",
    notes: "",
    items: [],
  }
}

/** Seeds the form from an existing transaction when editing. */
function formStateFromTransaction(transaction: Transaction): TransactionFormState {
  return {
    budget_id: transaction.budget_id,
    budget_category_id: transaction.budget_category_id,
    merchant_name: transaction.merchant_name ?? "",
    description: transaction.description,
    amount: transaction.amount,
    transaction_date: transaction.transaction_date.slice(0, 10),
    payment_method: transaction.payment_method,
    notes: transaction.notes ?? "",
    items: (transaction.items ?? []).map(({ name, quantity, unit_price }) => ({
      name,
      quantity,
      unit_price,
    })),
  }
}

/**
 * Route wrapper for the expense form: loads the transaction in edit mode,
 * remounts the form per transaction, and handles the not-found case.
 */
export function TransactionFormPage() {
  const params = useParams()
  const transactionId = params.id
  const isEditing = Boolean(transactionId)

  const { data: transaction, isLoading: transactionLoading } = useTransaction(
    transactionId ?? "",
  )
  const { data: formOptions, isLoading: optionsLoading } = useFormOptions()

  if (isEditing && transactionLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (isEditing && !transaction) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 p-4 text-center sm:p-6 lg:p-8">
        <p className="font-medium">Transaction not found</p>
        <Button variant="outline" onClick={() => window.location.assign("/transactions")}>
          Back to transactions
        </Button>
      </div>
    )
  }

  return (
    <TransactionForm
      key={transaction?.id ?? "new"}
      transaction={transaction ?? null}
      formOptions={formOptions ?? null}
      optionsLoading={optionsLoading}
    />
  )
}

/**
 * The expense form itself. Mirrors the API's payload rule: an expense carries
 * either a manually entered `amount` or an item breakdown — when items exist
 * the total is computed from them and `amount` is omitted.
 */
function TransactionForm({
  transaction,
  formOptions,
  optionsLoading,
}: {
  transaction: Transaction | null
  formOptions: FormOptions | null
  optionsLoading: boolean
}) {
  const navigate = useNavigate()
  const csrfToken = useCsrfToken()
  const isEditing = Boolean(transaction)
  const createMutation = useCreateTransaction(csrfToken)
  const updateMutation = useUpdateTransaction(csrfToken)

  const [formData, setFormData] = useState<TransactionFormState>(() => {
    if (transaction) {
      return formStateFromTransaction(transaction)
    }

    const initial = emptyFormState()

    return {
      ...initial,
      budget_id: formOptions?.budgets[0]?.id ?? initial.budget_id,
      budget_category_id:
        formOptions?.categories[0]?.id ?? initial.budget_category_id,
    }
  })
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const errorFor = (field: string) => fieldErrors[field]?.[0]

  const itemNames = useMemo(
    () =>
      [
        ...new Set(
          formData.items
            .map((item) => normalizeItemName(item.name))
            .filter(Boolean),
        ),
      ],
    [formData.items],
  )
  const { histories, isLoading: priceHistoryLoading, error: priceHistoryError } =
    useItemPriceHistories(itemNames, transaction?.id)

  const selectedBudget = useMemo(
    () => formOptions?.budgets.find((budget) => budget.id === formData.budget_id),
    [formOptions, formData.budget_id],
  )
  const currency = selectedBudget?.currency ?? "PHP"

  const total =
    formData.items.length > 0 ? itemsTotal(formData.items) : formData.amount || "0.00"

  // Replaces the item list and recomputes the amount, since items own the total.
  const updateItems = (items: TransactionItemInput[]) => {
    setFormData((current) => ({
      ...current,
      items,
      amount: items.length > 0 ? itemsTotal(items) : "",
    }))
  }

  // Sends amount XOR items per the API contract and routes back to the list
  // on success; field errors are mapped onto the form.
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError("")
    setFieldErrors({})

    const payload = {
      budget_id: formData.budget_id,
      budget_category_id: formData.budget_category_id,
      merchant_name: formData.merchant_name,
      description: formData.description,
      amount: formData.items.length > 0 ? undefined : formData.amount,
      transaction_date: formData.transaction_date,
      payment_method: formData.payment_method,
      notes: formData.notes,
      items: formData.items.length > 0 ? formData.items : undefined,
    }

    try {
      if (transaction) {
        await updateMutation.mutateAsync({ id: transaction.id, data: payload })
      } else {
        await createMutation.mutateAsync(payload)
      }

      navigate("/transactions")
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors)

        if (Object.keys(error.fieldErrors).length > 0) {
          setFormError("Please fix the highlighted fields and try again.")

          return
        }
      }

      setFormError(
        error instanceof Error ? error.message : "Unable to save the expense.",
      )
    }
  }

  const pageTitle = isEditing ? "Edit expense" : "Add expense"
  const canSubmit =
    !createMutation.isPending &&
    !updateMutation.isPending &&
    (formOptions?.budgets.length ?? 0) > 0 &&
    (formOptions?.categories.length ?? 0) > 0

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
      <header className="grid gap-4">
        <Link
          to="/transactions"
          className="inline-flex w-fit items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to transactions
        </Link>
        <div className="grid gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            {isEditing
              ? "Update your purchase details"
              : "Capture the details behind your spending"}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{pageTitle}</h1>
        </div>
      </header>

      {optionsLoading && (
        <div className="h-72 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />
      )}

      {!optionsLoading && formOptions && formOptions.budgets.length === 0 && (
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

      {!optionsLoading &&
        formOptions &&
        formOptions.categories.length === 0 &&
        formOptions.budgets.length > 0 && (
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
                Choose the budget and record where and when you spent.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="budget-select">Budget</Label>
                  <Select
                    value={formData.budget_id}
                    onValueChange={(value) =>
                      setFormData((current) => ({ ...current, budget_id: value }))
                    }
                  >
                    <SelectTrigger id="budget-select" className="w-full">
                      <SelectValue placeholder="Select a budget" />
                    </SelectTrigger>
                    <SelectContent>
                      {formOptions?.budgets.map((budget) => (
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
                    value={formData.budget_category_id}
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
                      {formOptions?.categories.map((category) => (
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
                    <p className="text-sm text-red-600">
                      {errorFor("budget_category_id")}
                    </p>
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
                    Merchant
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
                    {formOptions?.merchants.map((merchant) => (
                      <option key={merchant.id} value={merchant.name} />
                    ))}
                  </datalist>
                  <p className="text-xs text-muted-foreground">
                    New names are saved as your private suggestions.
                  </p>
                  {errorFor("merchant_name") && (
                    <p className="text-sm text-red-600">
                      {errorFor("merchant_name")}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="date">Purchase date</Label>
                  <Input
                    id="date"
                    type="date"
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
                    <p className="text-sm text-red-600">
                      {errorFor("transaction_date")}
                    </p>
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
                    <p className="text-sm text-red-600">
                      {errorFor("payment_method")}
                    </p>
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
                  Add products and unit prices to compare costs over time.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full shrink-0 sm:w-auto"
                onClick={() =>
                  updateItems([
                    ...formData.items,
                    { name: "", quantity: "1", unit_price: "" },
                  ])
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
                  <p className="text-sm font-medium">No item details added</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Item breakdown is optional. Add products like eggs or bread to compare
                    their prices between visits.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {formData.items.map((item, index) => (
                    <TransactionItemFields
                      key={index}
                      item={item}
                      index={index}
                      currency={currency}
                      merchantName={formData.merchant_name}
                      history={histories[normalizeItemName(item.name)] ?? []}
                      priceHistoryLoading={priceHistoryLoading}
                      errorFor={(field) => errorFor(`items.${index}.${field}`)}
                      onChange={(next) =>
                        updateItems(
                          formData.items.map((current, itemIndex) =>
                            itemIndex === index ? next : current,
                          ),
                        )
                      }
                      onRemove={() =>
                        updateItems(
                          formData.items.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    />
                  ))}
                </div>
              )}
              {errorFor("items") && (
                <p className="text-sm text-red-600">{errorFor("items")}</p>
              )}
              {priceHistoryError && (
                <p role="status" className="text-sm text-red-600">
                  {priceHistoryError}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="grid min-w-0 gap-4 lg:sticky lg:top-6">
          <Card className="gap-0 py-0">
            <CardHeader className="gap-0 border-b border-border px-5 py-4">
              <CardTitle className="text-base">Expense total</CardTitle>
              <CardDescription>
                {formData.items.length > 0
                  ? "Calculated from your item details"
                  : "Enter a total or add item details"}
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
                  <Label htmlFor="amount">Total amount</Label>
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
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}
              <div className="grid gap-2 border-t border-border pt-4">
                <Button type="submit" className="w-full" disabled={!canSubmit}>
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <span
                      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                      aria-hidden="true"
                    />
                  )}
                  {isEditing ? "Save changes" : "Save expense"}
                </Button>
                <Button asChild type="button" variant="outline" className="w-full">
                  <Link to="/transactions">Cancel</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          <p className="px-1 text-xs leading-relaxed text-muted-foreground">
            Your merchant and item history is private to your account and helps you spot
            price changes over time.
          </p>
        </aside>
      </form>
    </div>
  )
}

/**
 * Fieldset for one purchase item, showing the line total and the latest saved
 * unit price per merchant, including a comparison against the price at the
 * merchant currently selected.
 */
function TransactionItemFields({
  item,
  index,
  currency,
  merchantName,
  history,
  priceHistoryLoading,
  errorFor,
  onChange,
  onRemove,
}: {
  item: TransactionItemInput
  index: number
  currency: string
  merchantName: string
  history: Array<{
    merchant_name: string | null
    unit_price: string
    transaction_date: string
  }>
  priceHistoryLoading: boolean
  errorFor: (field: "name" | "quantity" | "unit_price") => string | undefined
  onChange: (item: TransactionItemInput) => void
  onRemove: () => void
}) {
  const normalizedName = normalizeItemName(item.name)
  const previousPriceAtMerchant = merchantName.trim()
    ? history.find(
        (entry) =>
          normalizeItemName(entry.merchant_name ?? "") === normalizeItemName(merchantName),
      )
    : undefined
  const priceDifference =
    previousPriceAtMerchant && Number(item.unit_price) > 0
      ? Number(item.unit_price) - Number(previousPriceAtMerchant.unit_price)
      : null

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
        {normalizedName && (
          <div className="grid gap-2" aria-live="polite">
            {priceHistoryLoading && (
              <p className="text-muted-foreground">Checking your purchase history…</p>
            )}
            {history.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {history.map((entry, historyIndex) => (
                  <span
                    key={`${entry.merchant_name ?? "merchant"}-${historyIndex}`}
                    className="rounded-md border border-border bg-muted/40 px-2 py-1 text-foreground"
                  >
                    {entry.merchant_name ?? "Unspecified merchant"}:{" "}
                    {formatMoney(entry.unit_price, currency)}{" "}
                    <span className="text-muted-foreground">
                      · {formatCalendarDate(entry.transaction_date)}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              !priceHistoryLoading && (
                <p className="text-muted-foreground">
                  No previous price recorded for this item.
                </p>
              )
            )}
            {priceDifference !== null && (
              <p
                className={
                  priceDifference > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-emerald-700 dark:text-emerald-300"
                }
              >
                {priceDifference === 0
                  ? "Same as the latest price at this merchant."
                  : `${formatMoney(Math.abs(priceDifference), currency)} ${
                      priceDifference > 0 ? "higher" : "lower"
                    } than the latest price at this merchant.`}
              </p>
            )}
          </div>
        )}
      </div>
    </fieldset>
  )
}
