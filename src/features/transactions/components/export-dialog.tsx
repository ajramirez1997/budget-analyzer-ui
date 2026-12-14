import { useState } from "react"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { DateField } from "@/components/ui/date-field"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { exportTransactionsCsv } from "@/features/transactions/api/transaction-api"

type RangePreset = "all" | "this-month" | "last-month" | "this-year" | "custom"

/** Local-date helpers for the preset ranges (YYYY-MM-DD strings). */
function presetRange(preset: Exclude<RangePreset, "all" | "custom">): {
  from: string | null
  to: string | null
} {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  const iso = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

  if (preset === "this-month") {
    return {
      from: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: iso(now),
    }
  }
  if (preset === "last-month") {
    const firstOfLast = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastOfLast = new Date(now.getFullYear(), now.getMonth(), 0)
    return { from: iso(firstOfLast), to: iso(lastOfLast) }
  }
  // this-year
  return {
    from: `${now.getFullYear()}-01-01`,
    to: iso(now),
  }
}

/**
 * Export dialog: pick a date range (presets or custom) and download the
 * transactions as CSV.
 */
export function ExportDialog() {
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState<RangePreset>("this-month")
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const download = async () => {
    setError(null)
    let from: string | null = null
    let to: string | null = null

    if (preset === "custom") {
      if (!customFrom || !customTo) {
        setError("Choose both dates for a custom range.")
        return
      }
      if (customFrom > customTo) {
        setError("The start date must be on or before the end date.")
        return
      }
      from = customFrom
      to = customTo
    } else if (preset !== "all") {
      const range = presetRange(preset)
      from = range.from
      to = range.to
    }

    try {
      setIsExporting(true)
      const blob = await exportTransactionsCsv(from, to)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download =
        from && to ? `transactions-${from}-to-${to}.csv` : "transactions.csv"
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setOpen(false)
    } catch {
      setError("Could not export the transactions. Please try again.")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Download aria-hidden="true" />
          Export CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export transactions</DialogTitle>
          <DialogDescription>
            Download your recorded expenses as a CSV file.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="export-range">Date range</Label>
            <Select value={preset} onValueChange={(value) => setPreset(value as RangePreset)}>
              <SelectTrigger id="export-range" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="this-month">This month</SelectItem>
                <SelectItem value="last-month">Last month</SelectItem>
                <SelectItem value="this-year">This year</SelectItem>
                <SelectItem value="custom">Custom range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {preset === "custom" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="export-from">From</Label>
                <DateField
                  id="export-from"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="export-to">To</Label>
                <DateField
                  id="export-to"
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            onClick={() => void download()}
            disabled={isExporting}
          >
            {isExporting ? "Exporting..." : "Export CSV"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
