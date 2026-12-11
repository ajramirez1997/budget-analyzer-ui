import { AlertCircle, CheckCircle2, FileSearch, Loader2, Trash2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ReceiptStage } from "@/features/receipts/types/receipt-types"

/** Badge styling, icon, and copy for one receipt pipeline stage. */
export interface ReceiptStageConfig {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
  icon: LucideIcon
  /** One-line explanation of what the stage means, reused in empty states. */
  description: string
}

/**
 * The five user-facing stages of the receipt workflow:
 * Processing (OCR working) → Review (user checks the extraction) →
 * Confirmed (expense created), with Discarded and Failed as exits.
 */
export const RECEIPT_STAGES: Record<ReceiptStage, ReceiptStageConfig> = {
  processing: {
    label: "Processing",
    variant: "secondary",
    icon: Loader2,
    description: "We are extracting the details from this receipt.",
  },
  review: {
    label: "Review",
    variant: "warning",
    icon: FileSearch,
    description: "Extraction finished. Check the details, then confirm them as an expense.",
  },
  confirmed: {
    label: "Confirmed",
    variant: "success",
    icon: CheckCircle2,
    description: "Confirmed and recorded as an expense.",
  },
  discarded: {
    label: "Discarded",
    variant: "outline",
    icon: Trash2,
    description: "Discarded without creating an expense.",
  },
  failed: {
    label: "Failed",
    variant: "destructive",
    icon: AlertCircle,
    description: "Processing failed. You can try again.",
  },
}

/** Maps a raw API status to the user-facing pipeline stage it belongs to. */
export function receiptStage(status: string): ReceiptStage {
  switch (status) {
    case "pending":
    case "processing":
      return "processing"
    case "extracted":
    case "reviewed":
      return "review"
    case "confirmed":
      return "confirmed"
    case "discarded":
      return "discarded"
    case "failed":
      return "failed"
    default:
      return "processing"
  }
}

/** Order used for the status filter tabs (follows the pipeline). */
export const RECEIPT_STAGE_ORDER: ReceiptStage[] = [
  "processing",
  "review",
  "confirmed",
  "discarded",
  "failed",
]
