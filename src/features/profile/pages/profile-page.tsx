import { zodResolver } from "@hookform/resolvers/zod"
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  KeyRound,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useOutletContext } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { IconButtonWithTooltip } from "@/components/shared/icon-button-with-tooltip"
import { PasswordInput } from "@/features/auth/components/password-input"
import { VerificationNotice } from "@/features/auth/components/verification-notice"
import { useChangePassword, useUpdateProfile } from "@/features/auth/hooks/use-auth"
import { Switch } from "@/components/ui/switch"
import { Link as RouterLink } from "react-router-dom"
import { DeleteAccountCard } from "@/features/profile/components/delete-account-card"
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
  profileSchema,
  type ProfileFormValues,
} from "@/features/auth/schemas/auth-schemas"
import type { User } from "@/features/auth/types/auth-types"
import {
  useArchiveBudget,
  useBudgets,
  useCreateBudget,
  useDeleteBudget,
  useMoveBudgetExpenses,
  useRestoreBudget,
  useUpdateBudget,
} from "@/features/budgets/hooks/use-budgets"
import type { Budget } from "@/features/budgets/types/budget-types"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import { formatCalendarDate, formatMoney } from "@/lib/format"
import { CURRENCIES } from "@/lib/currency"
import { cn } from "@/lib/utils"

/**
 * Picks the most specific message for a failed budget action: per-field API
 * errors (such as `errors.budget` on the last-active-budget guard) win over
 * the generic envelope message.
 */
function budgetActionMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const fieldMessage =
      error.fieldErrors.budget?.[0] ??
      error.fieldErrors.transactions?.[0] ??
      error.fieldErrors.target_budget_id?.[0]

    if (fieldMessage) {
      return fieldMessage
    }
  }

  return error instanceof Error ? error.message : fallback
}

/**
 * Account settings: profile details, budget lifecycle (archive, restore,
 * move expenses, delete), and password change. An email change requires
 * re-verification, so the success message reports whether a verification
 * link was sent to the new address.
 */
export function ProfilePage() {
  const user = useOutletContext<User>()
  const csrfToken = useCsrfToken()
  const changePassword = useChangePassword()
  const updateProfile = useUpdateProfile()
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [profileSuccessMessage, setProfileSuccessMessage] = useState<string | null>(null)
  // The "Move expenses" dialog: which budget is being emptied and the chosen
  // target, held at page level so any row can open it.
  const [moveSource, setMoveSource] = useState<Budget | null>(null)
  const [moveTargetId, setMoveTargetId] = useState("")
  const [moveError, setMoveError] = useState("")
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  })

  const { data: budgets, isLoading: budgetsLoading } = useBudgets()
  const archiveBudget = useArchiveBudget(csrfToken)
  const restoreBudget = useRestoreBudget(csrfToken)
  const moveExpenses = useMoveBudgetExpenses(csrfToken)
  const deleteBudget = useDeleteBudget(csrfToken)
  const createBudget = useCreateBudget(csrfToken)
  const updateBudget = useUpdateBudget(csrfToken)

  // The budget create/edit dialog: blank for a new budget, pre-filled when an
  // existing one is being edited; the same form serves both modes.
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [budgetForm, setBudgetForm] = useState({
    name: "",
    spending_limit: "",
    currency: "PHP",
  })
  const [budgetFormError, setBudgetFormError] = useState("")
  const [budgetFieldErrors, setBudgetFieldErrors] = useState<Record<string, string[]>>({})

  // The first failed budget action, rendered as an inline alert in the card.
  const failedBudgetAction = [
    archiveBudget,
    restoreBudget,
    moveExpenses,
    deleteBudget,
  ].find((mutation) => mutation.isError)

  // Saves profile changes; the message distinguishes a plain save from an
  // email change that needs (or failed to get) a verification link.
  const submitProfile = handleProfileSubmit((values) => {
    setProfileSuccessMessage(null)
    const emailChanged = values.email.trim().toLowerCase() !== user.email.toLowerCase()
    updateProfile.mutate(values, {
      onSuccess: (result) => {
        resetProfile({ name: result.user.name, email: result.user.email })
        setProfileSuccessMessage(
          emailChanged
            ? result.verification_email_sent
              ? "Profile saved. A verification link was sent to your new email address."
              : "Profile saved, but we couldn't send a verification link. You can try again below."
            : "Profile details saved.",
        )
      },
    })
  })

  // A wrong current password comes back as an API field error rather than a
  // thrown session failure, so it is rendered inline.
  const submit = handleSubmit(({ currentPassword, newPassword }) => {
    setSuccessMessage(null)
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          reset()
          setSuccessMessage("Password changed. Your other active sessions have been revoked.")
        },
      },
    )
  })
  const fieldErrors = changePassword.error instanceof ApiError
    ? changePassword.error.fieldErrors
    : {}
  const profileFieldErrors = updateProfile.error instanceof ApiError
    ? updateProfile.error.fieldErrors
    : {}

  // Opens the budget dialog: blank for a new budget, pre-filled with the
  // budget's saved values when editing, so editing starts from saved state.
  const openBudgetDialog = (budget?: Budget) => {
    setEditingBudget(budget ?? null)
    setBudgetForm(
      budget
        ? {
            name: budget.name,
            spending_limit: budget.spending_limit,
            currency: budget.currency,
          }
        : { name: "", spending_limit: "", currency: "PHP" },
    )
    setBudgetFormError("")
    setBudgetFieldErrors({})
    setBudgetDialogOpen(true)
  }

  // Saves the budget via create or update; API field errors map back onto the
  // matching inputs and the dialog closes on success.
  const submitBudget = async (event: React.FormEvent) => {
    event.preventDefault()
    setBudgetFormError("")
    setBudgetFieldErrors({})

    try {
      if (editingBudget) {
        await updateBudget.mutateAsync({ id: editingBudget.id, data: budgetForm })
      } else {
        await createBudget.mutateAsync(budgetForm)
      }

      setBudgetDialogOpen(false)
    } catch (submissionError) {
      if (submissionError instanceof ApiError) {
        setBudgetFieldErrors(submissionError.fieldErrors)

        const budgetError =
          submissionError.fieldErrors.name?.[0] ??
          submissionError.fieldErrors.currency?.[0] ??
          submissionError.fieldErrors.spending_limit?.[0]

        if (budgetError) {
          setBudgetFormError(budgetError)

          return
        }
      }

      setBudgetFormError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to save the budget.",
      )
    }
  }

  // Row actions; mutation errors render in the alert inside the Budgets card.
  const archive = (budget: Budget) => {
    void archiveBudget.mutateAsync(budget.id).catch(() => {
      // The mutation error is rendered inside the card.
    })
  }

  const restore = (budget: Budget) => {
    void restoreBudget.mutateAsync(budget.id).catch(() => {
      // The mutation error is rendered inside the card.
    })
  }

  const remove = (budget: Budget) => {
    void deleteBudget.mutateAsync(budget.id).catch(() => {
      // The mutation error is rendered inside the card.
    })
  }

  // Moves every expense to the chosen target and deletes the source budget;
  // API errors (missing/archived/same target, last-budget guard) render in
  // the dialog.
  const submitMove = async () => {
    if (!moveSource) {
      return
    }

    setMoveError("")

    try {
      await moveExpenses.mutateAsync({
        id: moveSource.id,
        data: { target_budget_id: moveTargetId },
      })
      setMoveSource(null)
    } catch (moveSubmitError) {
      setMoveError(budgetActionMessage(moveSubmitError, "Unable to move the expenses."))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:gap-8 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Account</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your settings</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">
            Manage your profile, budgets, and password.
          </p>
        </div>
      </div>

      <VerificationNotice user={user} />

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1.5">
            <CardTitle className="text-base">Price sharing</CardTitle>
            <CardDescription>
              Contribute anonymized item prices (name, price, merchant, month) so
              nearby shoppers can spot discounts. Never links to you or your budget.
            </CardDescription>
          </div>
          <Switch
            checked={user.share_prices}
            disabled={updateProfile.isPending}
            onCheckedChange={(checked) => {
              updateProfile.mutate(
                { name: user.name, email: user.email, share_prices: checked },
                {
                  onError: () => {
                    setProfileSuccessMessage(null)
                  },
                },
              )
            }}
            aria-label="Share item prices anonymously"
          />
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile details</CardTitle>
          <CardDescription>
            Changing your email address requires verifying the new address.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {profileSuccessMessage && (
            <Alert className="border-primary/25 bg-accent text-accent-foreground">
              {profileSuccessMessage}
            </Alert>
          )}
          {updateProfile.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {updateProfile.error instanceof ApiError && updateProfile.error.status === 409
                ? "That email address is already associated with another account."
                : updateProfile.error.message}
            </Alert>
          )}
          <form className="space-y-5" onSubmit={submitProfile} noValidate>
            <div className="space-y-2">
              <label htmlFor="profile-name" className="text-sm font-medium">Name</label>
              <Input
                id="profile-name"
                autoComplete="name"
                aria-invalid={Boolean(profileErrors.name || profileFieldErrors.name)}
                aria-describedby={profileErrors.name || profileFieldErrors.name ? "profile-name-error" : undefined}
                {...registerProfile("name")}
              />
              {(profileErrors.name?.message || profileFieldErrors.name?.[0]) && (
                <p id="profile-name-error" className="text-sm text-destructive">
                  {profileErrors.name?.message ?? profileFieldErrors.name?.[0]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label htmlFor="profile-email" className="text-sm font-medium">Email address</label>
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(profileErrors.email || profileFieldErrors.email)}
                aria-describedby={profileErrors.email || profileFieldErrors.email ? "profile-email-error" : undefined}
                {...registerProfile("email")}
              />
              {(profileErrors.email?.message || profileFieldErrors.email?.[0]) && (
                <p id="profile-email-error" className="text-sm text-destructive">
                  {profileErrors.email?.message ?? profileFieldErrors.email?.[0]}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving profile..." : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Budgets, password form, and legal cards sit side by side on wide
          screens, stretching to equal heights per row. */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
        <Card>
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1.5">
              <CardTitle className="text-base">Budgets</CardTitle>
              <CardDescription>
                All budgets on your account, including archived ones.
              </CardDescription>
            </div>
            <Button type="button" size="sm" onClick={() => openBudgetDialog()}>
              <Plus aria-hidden="true" />
              New budget
            </Button>
          </CardHeader>
          {failedBudgetAction && (
            <p role="alert" className="px-6 text-sm text-destructive">
              {budgetActionMessage(failedBudgetAction.error, "Unable to update the budget.")}
            </p>
          )}
          <CardContent className="divide-y divide-border">
            {budgetsLoading && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Loading your budgets...
              </p>
            )}
            {budgets && budgets.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <Wallet className="size-5" aria-hidden="true" />
                </span>
                <div className="grid gap-1">
                  <p className="font-medium">No budgets yet</p>
                  <p className="text-sm text-muted-foreground">
                    Create your first budget to start tracking spending.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openBudgetDialog()}
                >
                  <Plus aria-hidden="true" />
                  New budget
                </Button>
              </div>
            )}
            {budgets?.map((budget) => (
              <div
                key={budget.id}
                className={cn(
                  "flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between",
                  budget.archived_at && "opacity-75",
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{budget.name}</p>
                    {budget.archived_at && (
                      <Badge variant="secondary">
                        Archived {formatCalendarDate(budget.archived_at)}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    Limit {formatMoney(budget.spending_limit, budget.currency)} ·{" "}
                    {budget.currency}
                  </p>
                </div>
                <div className="flex flex-wrap shrink-0 items-center gap-1">
                  <IconButtonWithTooltip
                    label={`Edit "${budget.name}"`}
                    variant="ghost"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => openBudgetDialog(budget)}
                  >
                    <Pencil aria-hidden="true" />
                  </IconButtonWithTooltip>
                  {budget.archived_at ? (
                    <IconButtonWithTooltip
                      label={`Restore "${budget.name}"`}
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => restore(budget)}
                      disabled={restoreBudget.isPending}
                    >
                      <ArchiveRestore aria-hidden="true" />
                    </IconButtonWithTooltip>
                  ) : (
                    <ConfirmDialog
                      trigger={
                        <IconButtonWithTooltip
                          label={`Archive "${budget.name}"`}
                          variant="ghost"
                          className="text-muted-foreground hover:text-foreground"
                          disabled={archiveBudget.isPending}
                        >
                          <Archive aria-hidden="true" />
                        </IconButtonWithTooltip>
                      }
                      icon={<Archive className="size-5" aria-hidden="true" />}
                      title={`Archive "${budget.name}"?`}
                      description="Archived budgets keep their history but leave the dashboard. Budgets with expenses cannot be archived."
                      confirmLabel="Archive"
                      onConfirm={() => archive(budget)}
                      loading={archiveBudget.isPending}
                    />
                  )}
                  <IconButtonWithTooltip
                    label={`Move "${budget.name}" expenses`}
                    variant="ghost"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setMoveSource(budget)
                      setMoveTargetId("")
                      setMoveError("")
                    }}
                  >
                    <ArrowRightLeft aria-hidden="true" />
                  </IconButtonWithTooltip>
                  <ConfirmDialog
                    trigger={
                      <IconButtonWithTooltip
                        label={`Delete "${budget.name}"`}
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={deleteBudget.isPending}
                      >
                        <Trash2 aria-hidden="true" />
                      </IconButtonWithTooltip>
                    }
                    icon={<Trash2 className="size-5" aria-hidden="true" />}
                    title={`Delete "${budget.name}"?`}
                    description="Only empty budgets can be deleted, and your last budget is always kept. Move its expenses to another budget first."
                    confirmLabel="Delete"
                    onConfirm={() => remove(budget)}
                    loading={deleteBudget.isPending}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <span className="mb-2 grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
              <KeyRound size={19} aria-hidden="true" />
            </span>
            <CardTitle className="text-base">Change password</CardTitle>
            <CardDescription>
              Confirm your current password. This action rotates your session and revokes other sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {successMessage && <Alert className="border-primary/25 bg-accent text-accent-foreground">{successMessage}</Alert>}
            {changePassword.isError && (
              <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
                {changePassword.error.message}
              </Alert>
            )}
            <form className="space-y-5" onSubmit={submit} noValidate>
              <PasswordInput
                id="current-password"
                label="Current password"
                autoComplete="current-password"
                registration={register("currentPassword")}
                error={errors.currentPassword?.message ?? fieldErrors.current_password?.[0]}
              />
              <PasswordInput
                id="new-password"
                label="New password"
                autoComplete="new-password"
                registration={register("newPassword")}
                error={errors.newPassword?.message ?? fieldErrors.new_password?.[0]}
              />
              <PasswordInput
                id="confirm-password"
                label="Confirm new password"
                autoComplete="new-password"
                registration={register("confirmPassword")}
                error={errors.confirmPassword?.message}
              />
              <Button type="submit" className="h-11 w-full sm:w-auto" disabled={changePassword.isPending}>
                {changePassword.isPending ? "Updating password..." : "Update password"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <DeleteAccountCard email={user.email} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Legal</CardTitle>
            <CardDescription>
              The rules and privacy practices that govern your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid content-center gap-2 text-sm">
            <RouterLink
              to="/terms"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-6 items-center font-medium text-foreground underline-offset-2 hover:underline"
            >
              Terms of Service
            </RouterLink>
            <RouterLink
              to="/privacy"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-6 items-center font-medium text-foreground underline-offset-2 hover:underline"
            >
              Privacy Policy
            </RouterLink>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={moveSource !== null}
        onOpenChange={(dialogOpen) => {
          if (!dialogOpen) {
            setMoveSource(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move expenses</DialogTitle>
            <DialogDescription>
              Move every expense from {moveSource?.name ?? "this budget"} to
              another budget. The source budget is deleted afterwards.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="move-target">Target budget</Label>
              <Select value={moveTargetId} onValueChange={setMoveTargetId}>
                <SelectTrigger id="move-target" className="w-full">
                  <SelectValue placeholder="Select a budget" />
                </SelectTrigger>
                <SelectContent>
                  {(budgets ?? [])
                    .filter(
                      (candidate) =>
                        candidate.id !== moveSource?.id && candidate.archived_at === null,
                    )
                    .map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            {moveError && (
              <p role="alert" className="text-sm text-destructive">
                {moveError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMoveSource(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void submitMove()}
                disabled={!moveTargetId || moveExpenses.isPending}
              >
                {moveExpenses.isPending && (
                  <span
                    className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                    aria-hidden="true"
                  />
                )}
                Move expenses
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={budgetDialogOpen} onOpenChange={setBudgetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBudget ? "Edit budget" : "New budget"}</DialogTitle>
            <DialogDescription>
              Set the name, spending limit, and currency for this budget.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitBudget} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="budget-name">Name</Label>
              <Input
                id="budget-name"
                required
                maxLength={100}
                placeholder="e.g. Monthly budget"
                value={budgetForm.name}
                onChange={(event) =>
                  setBudgetForm({ ...budgetForm, name: event.target.value })
                }
                aria-invalid={Boolean(budgetFieldErrors.name)}
              />
              {budgetFieldErrors.name?.[0] && (
                <p className="text-sm text-red-600">{budgetFieldErrors.name[0]}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="spending_limit">Spending budget</Label>
              <Input
                id="spending_limit"
                type="number"
                min="0"
                step="0.01"
                value={budgetForm.spending_limit}
                onChange={(event) =>
                  setBudgetForm({
                    ...budgetForm,
                    spending_limit: event.target.value,
                  })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="currency">Currency</Label>
              <Select
                value={budgetForm.currency}
                onValueChange={(value) =>
                  setBudgetForm({ ...budgetForm, currency: value })
                }
              >
                <SelectTrigger id="currency" className="w-full">
                  <SelectValue placeholder="Select a currency" />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      {option.code} — {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {budgetFormError && (
              <p role="alert" className="text-sm text-destructive">
                {budgetFormError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="submit"
                disabled={createBudget.isPending || updateBudget.isPending}
              >
                {(createBudget.isPending || updateBudget.isPending) && (
                  <span
                    className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                    aria-hidden="true"
                  />
                )}
                {editingBudget ? "Save changes" : "Create budget"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
