import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Date input that opens the native calendar when clicked anywhere in the
 * field (the picker keeps the input focused, so typing still works), with the
 * calendar affordance pinned to the field's right edge.
 */
function DateField({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  const openPicker = () => {
    const input = inputRef.current
    if (!input) {
      return
    }
    try {
      input.showPicker()
    } catch {
      // Older browsers refuse programmatic picker opening; focusing keeps
      // keyboard entry working instead.
      input.focus()
    }
  }

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        type="date"
        onClick={openPicker}
        {...props}
        className={cn(
          "border-input placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 cursor-pointer rounded-md border bg-transparent px-3 py-1 pr-10 text-base shadow-xs transition-[color,box-shadow] outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          "[&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none",
          className
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={openPicker}
        className="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition-colors hover:text-foreground"
      >
        <CalendarIcon className="size-4" />
      </button>
    </div>
  )
}

export { DateField }
