import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

/** Inline notification box (role="alert") for messages like errors and confirmations. */
export function Alert({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="alert"
      className={cn("rounded-lg border border-border bg-muted/60 px-4 py-3 text-sm text-foreground", className)}
      {...props}
    />
  )
}
