import { NavLink as ReactNavLink, type NavLinkProps } from "react-router-dom"
import { cn } from "@/lib/utils"

/** Router NavLink pre-styled with the app's active/inactive navigation colors. */
function NavLink({ className, children, ...props }: NavLinkProps) {
  return (
    <ReactNavLink
      {...props}
      className={(renderProps) =>
        cn(
          "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          renderProps.isActive
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          typeof className === "function" ? className(renderProps) : className,
        )
      }
    >
      {children}
    </ReactNavLink>
  )
}

export { NavLink }
