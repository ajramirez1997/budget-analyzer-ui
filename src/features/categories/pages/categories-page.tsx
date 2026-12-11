import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Pencil, Plus, Trash2 } from "lucide-react"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CategoryIcon } from "@/components/shared/category-icon"
import { getCategoryIcon } from "@/components/shared/category-icon-registry"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { IconButtonWithTooltip } from "@/components/shared/icon-button-with-tooltip"
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/features/budgets/hooks/use-categories"
import { getCategoryIcons } from "@/features/budgets/api/budget-api"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"
import { ApiError } from "@/lib/api/client"
import { cn } from "@/lib/utils"
import type {
  BudgetCategory,
  CreateCategoryRequest,
} from "@/features/budgets/types/budget-types"

/**
 * Lists the user's expense categories with create/edit dialog and delete.
 * Mirrors the API's archive rule: categories already used by expenses are
 * archived rather than removed, which the delete confirmation explains.
 */
export function CategoriesPage() {
  const csrfToken = useCsrfToken()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetCategory | null>(null)
  const [form, setForm] = useState<CreateCategoryRequest>({
    name: "",
    color: "#10B981",
    icon: "tag",
  })
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const { data: categories, isLoading, error } = useCategories()
  const createCategory = useCreateCategory(csrfToken)
  const updateCategory = useUpdateCategory(csrfToken)
  const deleteCategory = useDeleteCategory(csrfToken)

  // Opens the dialog in create mode with the default color/icon.
  const openCreate = () => {
    setEditing(null)
    setForm({ name: "", color: "#10B981", icon: "tag" })
    setFormError("")
    setFieldErrors({})
    setOpen(true)
  }

  // Opens the dialog pre-filled with the category's current values.
  const openEdit = (category: BudgetCategory) => {
    setEditing(category)
    setForm({
      name: category.name,
      color: category.color,
      icon: category.icon,
    })
    setFormError("")
    setFieldErrors({})
    setOpen(true)
  }

  // Persists the dialog as an update or create; API field errors map back
  // onto the matching inputs.
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError("")
    setFieldErrors({})

    try {
      if (editing) {
        await updateCategory.mutateAsync({ id: editing.id, data: form })
      } else {
        await createCategory.mutateAsync(form)
      }

      setOpen(false)
    } catch (submissionError) {
      if (submissionError instanceof ApiError) {
        setFieldErrors(submissionError.fieldErrors)

        const fieldError =
          submissionError.fieldErrors.name?.[0] ??
          submissionError.fieldErrors.color?.[0] ??
          submissionError.fieldErrors.icon?.[0]

        if (fieldError) {
          setFormError(fieldError)

          return
        }
      }

      setFormError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to save the category.",
      )
    }
  }

  // Deletes after the confirm dialog; the API archives in-use categories
  // instead of hard-deleting them, and mutation errors render above the list.
  const remove = (category: BudgetCategory) => {
    void deleteCategory.mutateAsync(category.id).catch(() => {
      // The mutation error is rendered above the list.
    })
  }

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:gap-8 md:p-8">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-3 p-4 text-center md:p-8">
        <p className="font-medium">Unable to load your categories</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:gap-8 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Organize your expenses
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Categories
          </h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" />
              New category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit category" : "Create category"}
              </DialogTitle>
              <DialogDescription>
                Customize how expenses are grouped.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="category-name">Label</Label>
                <Input
                  id="category-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name?.[0] && (
                  <p className="text-sm text-red-600">{fieldErrors.name[0]}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category-color">Color</Label>
                  <Input
                    id="category-color"
                    type="color"
                    value={form.color}
                    onChange={(event) =>
                      setForm({ ...form, color: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.color)}
                  />
                  {fieldErrors.color?.[0] && (
                    <p className="text-sm text-red-600">{fieldErrors.color[0]}</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category-icon">Icon</Label>
                  <div className="flex items-center gap-2">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border"
                      style={{ color: form.color }}
                      aria-hidden="true"
                    >
                      <CategoryIcon name={form.icon} className="size-5" />
                    </span>
                    <IconPickerDialog
                      value={form.icon}
                      onSelect={(iconName) => setForm({ ...form, icon: iconName })}
                    />
                  </div>
                  {fieldErrors.icon?.[0] && (
                    <p className="text-sm text-red-600">{fieldErrors.icon[0]}</p>
                  )}
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="submit"
                  disabled={createCategory.isPending || updateCategory.isPending}
                >
                  {editing ? "Save changes" : "Create category"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-base">All categories</CardTitle>
          <CardDescription>Categories created for your account</CardDescription>
        </CardHeader>
        {deleteCategory.isError && (
          <p
            role="alert"
            className="px-6 text-sm text-destructive"
          >
            {deleteCategory.error instanceof ApiError &&
            deleteCategory.error.fieldErrors.category?.[0]
              ? deleteCategory.error.fieldErrors.category[0]
              : deleteCategory.error instanceof Error
                ? deleteCategory.error.message
                : "Unable to delete the category."}
          </p>
        )}
        <CardContent className="divide-y divide-border">
          {categories && categories.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              You do not have any categories yet. Create one to start organizing
              your expenses.
            </p>
          )}
          {categories?.map((category) => (
            <div
              key={category.id}
              className="group flex items-center justify-between gap-4 rounded-lg px-3 py-3 transition-colors hover:bg-muted/60"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted"
                  style={{ color: category.color }}
                >
                  <CategoryIcon name={category.icon} className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{category.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {category.is_default
                      ? "Default category"
                      : category.is_active
                        ? "Custom category"
                        : "Archived"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <IconButtonWithTooltip
                  label="Edit category"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => openEdit(category)}
                >
                  <Pencil aria-hidden="true" />
                </IconButtonWithTooltip>
                <ConfirmDialog
                  trigger={
                    <IconButtonWithTooltip
                      label="Delete category"
                      variant="ghost"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={deleteCategory.isPending}
                    >
                      <Trash2 aria-hidden="true" />
                    </IconButtonWithTooltip>
                  }
                  icon={<Trash2 className="size-5" aria-hidden="true" />}
                  title={`Delete "${category.name}"?`}
                  description="Categories already used by expenses will be archived instead."
                  confirmLabel="Delete"
                  onConfirm={() => remove(category)}
                  loading={deleteCategory.isPending}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

/** Lowercases and dashes icon names so form values match catalog keys ("Tag" → "tag"). */
const normalizeIconName = (name: string) =>
  name.trim().toLowerCase().replace(/[\s_]+/g, "-")

/**
 * In-app icon browser: a searchable grid of the server's curated category
 * icon catalog. The list is fetched once and cached, and every icon renders
 * from the eagerly bundled registry, so browsing never downloads extra code.
 */
function IconPickerDialog({
  value,
  onSelect,
}: {
  value: string
  onSelect: (iconName: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  // The catalog is server-defined and stable, so it is fetched once per
  // session and reused by every picker dialog.
  const { data, isPending } = useQuery({
    queryKey: ["category-icons"],
    queryFn: ({ signal }) => getCategoryIcons(signal),
    enabled: open,
    staleTime: Infinity,
  })

  // Catalog names matching the search substring, case-insensitively.
  const matches = useMemo(() => {
    const query = search.trim().toLowerCase()

    return (data?.icons ?? []).filter((name) => name.includes(query))
  }, [data, search])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          Browse Icon
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Browse icons</DialogTitle>
          <DialogDescription>
            Pick the icon that best represents this category.
          </DialogDescription>
        </DialogHeader>
        <Input
          placeholder="Search icons…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search icons"
        />
        {isPending ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading icons...
          </p>
        ) : (
          <div className="grid max-h-80 grid-cols-6 gap-1 overflow-y-auto sm:grid-cols-8">
            {matches.map((name) => {
              const Icon = getCategoryIcon(name)
              const isSelected = name === normalizeIconName(value)

              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={`Use icon ${name}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onSelect(name)
                    setOpen(false)
                  }}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected && "border-primary bg-primary/10 text-primary",
                  )}
                >
                  {Icon && <Icon className="size-4" aria-hidden="true" />}
                </button>
              )
            })}
            {matches.length === 0 && (
              <p className="col-span-6 py-6 text-center text-sm text-muted-foreground sm:col-span-8">
                No icons match “{search.trim()}”.
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
