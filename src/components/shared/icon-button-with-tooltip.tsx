import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type IconButtonWithTooltipProps = React.ComponentProps<typeof Button> & {
  /** Tooltip text, also used as the button's accessible label. */
  label: string
  /** The side of the button the tooltip renders on. */
  side?: React.ComponentProps<typeof TooltipContent>["side"]
}

/**
 * An icon-only `Button` that announces itself: the label shows as a tooltip on
 * hover and keyboard focus while `aria-label` keeps the button legible to
 * screen readers. Extra props (variant, className, disabled, onClick, ref)
 * pass straight through to the button, so it composes with Radix triggers
 * (confirm dialogs, dropdown menus) as a drop-in replacement for a plain icon
 * Button.
 */
export function IconButtonWithTooltip({
  label,
  side = "bottom",
  children,
  ...buttonProps
}: IconButtonWithTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" size="icon" aria-label={label} {...buttonProps}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  )
}
