import { LayoutDashboard, ReceiptText, Repeat, Tags, CreditCard, TrendingDown, BarChart3 } from "lucide-react"
import { NavLink } from "@/components/ui/nav-link"
import { cn } from "@/lib/utils"

const mainNavItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Transactions",
    href: "/transactions",
    icon: CreditCard,
  },
  {
    title: "Receipts",
    href: "/receipts",
    icon: ReceiptText,
  },
  {
    title: "Recurring",
    href: "/recurring",
    icon: Repeat,
  },
  {
    title: "Price watch",
    href: "/price-watch",
    icon: TrendingDown,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
  },
  {
    title: "Categories",
    href: "/categories",
    icon: Tags,
  },
]

/**
 * The workspace's primary navigation, shared by the desktop sidebar and the
 * mobile drawer. `onNavigate` lets the drawer close after any link click.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-col gap-1" aria-label="Main navigation">
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Menu
      </p>
      <div className="flex flex-col gap-1">
        {mainNavItems.map((item) => (
          <NavLink
            key={item.title}
            to={item.href}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "inline-flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive && "bg-accent text-accent-foreground"
              )
            }
          >
            <item.icon size={17} aria-hidden="true" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
