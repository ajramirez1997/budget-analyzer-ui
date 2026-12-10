import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

/** Renders the Budget Analyzer logo/wordmark as a link back to the dashboard. */
export function Brand({ className }: { className?: string }) {
  return (
    <Link
      to="/dashboard"
      className={cn("inline-flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
      aria-label="Budget Analyzer home"
    >
      <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" />
          <path d="M8 7h8M8 11h8M8 15h5M8 19h5" />
        </svg>
      </div>
      <div className="text-sm font-semibold tracking-tight text-foreground">
        Budget Analyzer
      </div>
    </Link>
  )
}