import { useCallback, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AlertCircle, ArrowLeft, FileText, Image, Loader2, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useReceiptFormOptions, useUploadReceipt } from "@/features/receipts/hooks/use-receipts"
import { useCsrfToken } from "@/features/auth/hooks/use-csrf-token"

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "application/pdf"]
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

/**
 * Full-page receipt uploader, following the add-expense form layout: the file
 * section first, then the optional pre-fill details. On success the user goes
 * straight to the review page, where the receipt processes live and the form
 * is pre-filled with the details captured here.
 */
export function ReceiptUploadPage() {
  const navigate = useNavigate()
  const csrfToken = useCsrfToken()
  const uploadMutation = useUploadReceipt(csrfToken)
  const { data: formOptions } = useReceiptFormOptions()

  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [isDragActive, setIsDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Pre-fill details captured before the OCR result exists.
  const [initialBudgetId, setInitialBudgetId] = useState("")
  const [initialDescription, setInitialDescription] = useState("")
  const [initialNotes, setInitialNotes] = useState("")
  const [fieldErrors, setFieldErrors] = useState<{ budget_id?: string; description?: string }>({})

  const budgets = useMemo(() => formOptions?.budgets ?? [], [formOptions?.budgets])
  // Fall back to the first budget while the user has not chosen one.
  const budgetId = budgets.some((budget) => budget.id === initialBudgetId)
    ? initialBudgetId
    : budgets[0]?.id ?? ""

  const validateFile = useCallback((f: File): string | null => {
    if (!ACCEPTED_TYPES.includes(f.type)) {
      return "Only JPEG, PNG, and PDF files are accepted."
    }
    if (f.size > MAX_FILE_SIZE) {
      return "File size must be less than 10MB."
    }
    return null
  }, [])

  const handleFileSelect = useCallback(
    (f: File | null) => {
      if (!f) return
      const validationError = validateFile(f)
      if (validationError) {
        setError(validationError)
        return
      }
      setError(null)
      setFile(f)
      if (f.type.startsWith("image/")) {
        setPreviewUrl(URL.createObjectURL(f))
      } else {
        setPreviewUrl(null)
      }
    },
    [validateFile],
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragActive(false)
      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile) handleFileSelect(droppedFile)
    },
    [handleFileSelect],
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0] ?? null
      handleFileSelect(selectedFile)
    },
    [handleFileSelect],
  )

  const removeFile = useCallback(() => {
    setFile(null)
    setPreviewUrl(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
    setProgress(0)
  }, [])

  const handleUpload = useCallback(async () => {
    if (!file) {
      // Keep the submit enabled and say what to do instead (submit-not-pre-disabled).
      setError("Choose a receipt file to upload first.")
      fileInputRef.current?.focus()
      return
    }

    // Budget and description are required; notes stay optional. Say what is
    // missing next to the field instead of disabling the button.
    if (!budgetId) {
      setFieldErrors((current) => ({ ...current, budget_id: "Select a budget" }))
      document.getElementById("upload-budget")?.focus()
      return
    }
    if (!initialDescription.trim()) {
      setFieldErrors((current) => ({ ...current, description: "Expense description is required" }))
      document.getElementById("upload-description")?.focus()
      return
    }

    try {
      setProgress(0)
      const result = await uploadMutation.mutateAsync({
        file,
        initial: {
          budget_id: budgetId,
          description: initialDescription.trim(),
          notes: initialNotes.trim(),
        },
        onProgress: (p) => {
          setProgress(p)
        },
      })
      navigate(`/receipts/${result.id}/review`)
    } catch {
      // The upload error is rendered in the card footer; the selected file is
      // kept so the user can simply press Upload again.
    }
  }, [file, uploadMutation, navigate, budgetId, initialDescription, initialNotes])

  const isUploading = uploadMutation.isPending

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
      <header className="grid gap-4">
        <Link
          to="/receipts"
          className="inline-flex w-fit items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to receipts
        </Link>
        <div className="grid gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            Capture a receipt and we'll extract the details
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">Upload receipt</h1>
        </div>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleUpload()
        }}
        className="grid min-w-0 gap-5 lg:gap-6"
      >
        {/* Initial details section */}
        <Card className="gap-0 py-0">
          <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
            <CardTitle className="text-base">Initial details</CardTitle>
            <CardDescription>
              Budget and expense description are required — they pre-fill the review form. Notes
              are optional. You can change everything after the scan.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 sm:gap-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="upload-budget">Budget</Label>
                <Select
                  value={budgetId}
                  onValueChange={(value) => {
                    setInitialBudgetId(value)
                    setFieldErrors((current) => ({ ...current, budget_id: undefined }))
                  }}
                >
                  <SelectTrigger
                    id="upload-budget"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.budget_id)}
                  >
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
                {fieldErrors.budget_id && (
                  <p role="alert" className="text-xs text-destructive">{fieldErrors.budget_id}</p>
                )}
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="upload-description">Expense description</Label>
                <Input
                  id="upload-description"
                  maxLength={255}
                  placeholder="e.g. Weekly groceries"
                  value={initialDescription}
                  onChange={(event) => {
                    setInitialDescription(event.target.value)
                    setFieldErrors((current) => ({ ...current, description: undefined }))
                  }}
                  aria-invalid={Boolean(fieldErrors.description)}
                />
                {fieldErrors.description && (
                  <p role="alert" className="text-xs text-destructive">{fieldErrors.description}</p>
                )}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="upload-notes">Notes</Label>
              <Textarea
                id="upload-notes"
                rows={3}
                maxLength={2000}
                placeholder="Optional details"
                value={initialNotes}
                onChange={(event) => setInitialNotes(event.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Uploading receipt section */}
        <Card className="gap-0 py-0">
          <CardHeader className="gap-0 border-b border-border px-5 py-4 sm:px-6">
            <CardTitle className="text-base">Uploading receipt</CardTitle>
            <CardDescription>
              Choose the file to scan — JPEG, PNG, or PDF, up to 10MB.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 sm:p-6">
            <div
              className={cn(
                "relative rounded-xl border-2 border-dashed p-6 transition-colors sm:p-8",
                isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              aria-label="Select or drop a receipt file"
            >
              {!file && (
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_TYPES.join(",")}
                  onChange={handleInputChange}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                  disabled={isUploading}
                  aria-label="Select receipt file"
                />
              )}
              {file ? (
                <div className="grid gap-4">
                  {/* Selected file preview */}
                  <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={`Selected receipt: ${file.name}`}
                        className="size-16 rounded-md object-cover"
                      />
                    ) : (
                      <div className="flex size-16 items-center justify-center rounded-md bg-muted/50">
                        <FileText className="size-8 text-muted-foreground" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB · {file.type}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={removeFile}
                      disabled={isUploading}
                      aria-label="Remove file"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </div>

                  {/* Upload progress */}
                  {isUploading && (
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Uploading...</span>
                        <span className="tabular-nums">{progress}%</span>
                      </div>
                      <Progress
                        value={progress}
                        className="h-2"
                        aria-label={`Upload progress ${progress}%`}
                      />
                    </div>
                  )}

                  {/* Replace the selected file */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    Choose a different file
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES.join(",")}
                    onChange={handleInputChange}
                    className="hidden"
                    disabled={isUploading}
                    aria-label="Replace receipt file"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="flex size-16 items-center justify-center rounded-xl bg-muted">
                    <Image className="size-8 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <div className="grid gap-1">
                    <p className="font-medium">Choose a receipt file</p>
                    <p className="text-sm text-muted-foreground">
                      <span className="sm:hidden">Tap to browse</span>
                      <span className="hidden sm:inline">Drag & drop it here, or browse</span>
                      {" · JPEG, PNG, PDF · max 10MB"}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p role="alert" className="flex items-start justify-center gap-1.5 text-center text-sm text-destructive sm:justify-start sm:text-left">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:px-6">
            {uploadMutation.isError && (
              <p role="alert" className="w-full text-sm text-destructive sm:order-1 sm:mr-auto sm:w-auto">
                {uploadMutation.error instanceof Error
                  ? uploadMutation.error.message
                  : "Failed to upload receipt. Please try again."}
              </p>
            )}
            <Button type="submit" className="w-full sm:order-3 sm:w-auto" disabled={isUploading}>
              {isUploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="size-4" aria-hidden="true" />
                  Upload receipt
                </>
              )}
            </Button>
            <Button type="button" variant="outline" asChild className="w-full sm:order-2 sm:w-auto">
              <Link to="/receipts">Cancel</Link>
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
