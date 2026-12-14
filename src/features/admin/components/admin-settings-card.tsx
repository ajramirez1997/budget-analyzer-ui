import { useState } from "react"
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
import { useAdminSettings, useUpdateAdminSettings } from "@/features/admin/hooks/use-admin-settings"
import type { AdminSettingsData } from "@/features/admin/types/admin-settings-types"

interface SettingsForm {
  receipt_monthly_quota: string
  price_deal_threshold_pct: string
  reminder_lead_days: string
  max_ocr_attempts: string
}

const FIELDS: Array<{ key: keyof SettingsForm; label: string; hint: string }> = [
  {
    key: "receipt_monthly_quota",
    label: "Monthly receipt quota",
    hint: "Receipts one user may upload per calendar month",
  },
  {
    key: "price_deal_threshold_pct",
    label: "Deal threshold (%)",
    hint: "How much cheaper a nearby price must be to surface as a deal",
  },
  {
    key: "reminder_lead_days",
    label: "Reminder lead time (days)",
    hint: "Days before a recurring expense that the reminder fires",
  },
  {
    key: "max_ocr_attempts",
    label: "Max OCR attempts",
    hint: "Retries allowed before a receipt is permanently failed",
  },
]

/** Seeds the editable form from the loaded settings. */
function seedForm(data: AdminSettingsData): SettingsForm {
  const valueOf = (key: string) =>
    data.settings.find((setting) => setting.key === key)?.value ?? ""
  return {
    receipt_monthly_quota: valueOf("receipt_monthly_quota"),
    price_deal_threshold_pct: valueOf("price_deal_threshold_pct"),
    reminder_lead_days: valueOf("reminder_lead_days"),
    max_ocr_attempts: valueOf("max_ocr_attempts"),
  }
}

/** Admin card for the runtime app settings — edits apply without redeploying. */
export function AdminSettingsCard() {
  const { data, isLoading } = useAdminSettings()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">App settings</CardTitle>
        <CardDescription>
          Runtime configuration — applies immediately, no redeploy needed.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="h-40 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
        ) : data ? (
          <SettingsFormFields
            key={data.settings.map((setting) => `${setting.key}=${setting.value}`).join("|")}
            data={data}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Settings could not be loaded.</p>
        )}
      </CardContent>
    </Card>
  )
}

/** Inner form: remounts when the loaded settings change, keeping edits local. */
function SettingsFormFields({ data }: { data: AdminSettingsData }) {
  const updateSettings = useUpdateAdminSettings()
  const [form, setForm] = useState<SettingsForm>(() => seedForm(data))
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setError(null)
    setSaved(false)
    updateSettings.mutate(form, {
      onSuccess: () => setSaved(true),
      onError: (mutationError) =>
        setError(
          mutationError instanceof Error
            ? mutationError.message
            : "Could not save the settings.",
        ),
    })
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key} className="grid gap-1.5">
            <Label htmlFor={`setting-${field.key}`}>{field.label}</Label>
            <Input
              id={`setting-${field.key}`}
              inputMode="decimal"
              value={form[field.key]}
              onChange={(event) =>
                setForm((current) => ({ ...current, [field.key]: event.target.value }))
              }
            />
            <p className="text-xs text-muted-foreground">{field.hint}</p>
          </div>
        ))}
      </div>

      {updateSettings.isError && (
        <p role="alert" className="text-sm text-destructive">
          {updateSettings.error instanceof Error
            ? updateSettings.error.message
            : "Could not save the settings."}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && !updateSettings.isError && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
          Settings saved.
        </p>
      )}

      <Button type="button" onClick={save} disabled={updateSettings.isPending}>
        {updateSettings.isPending ? "Saving..." : "Save settings"}
      </Button>
    </div>
  )
}
