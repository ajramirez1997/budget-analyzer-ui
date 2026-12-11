import { useLocation } from "react-router-dom"
import type { BreadcrumbItemType } from "@/components/shared/breadcrumbs"

const breadcrumbMap: Record<string, BreadcrumbItemType[]> = {
  "/": [{ title: "Dashboard", href: "/dashboard" }],
  "/dashboard": [{ title: "Dashboard", href: "/dashboard" }],
  "/categories": [{ title: "Categories", href: "/categories" }],
  "/recurring": [{ title: "Recurring", href: "/recurring" }],
  "/transactions": [{ title: "Transactions", href: "/transactions" }],
  "/transactions/new": [
    { title: "Transactions", href: "/transactions" },
    { title: "New expense", href: "/transactions/new" },
  ],
  "/profile": [{ title: "Settings", href: "/profile" }],
  "/maintenance/users": [{ title: "Users", href: "/maintenance/users" }],
  "/maintenance/users/new": [
    { title: "Users", href: "/maintenance/users" },
    { title: "New user", href: "/maintenance/users/new" },
  ],
}

/**
 * Resolves the breadcrumb trail for the current route. Known paths come from
 * a static map; edit routes are matched by pattern so each gets its own trail.
 */
export function useBreadcrumbs(): BreadcrumbItemType[] {
  const { pathname } = useLocation()

  if (pathname.match(/^\/transactions\/[^/]+\/edit$/)) {
    // The Laravel original keeps a static "New expense" leaf on this screen.
    return [
      { title: "Transactions", href: "/transactions" },
      { title: "New expense", href: "/transactions/new" },
    ]
  }

  if (pathname.match(/^\/maintenance\/users\/[^/]+\/edit$/)) {
    return [
      { title: "Users", href: "/maintenance/users" },
      { title: "Edit user", href: pathname },
    ]
  }

  return breadcrumbMap[pathname] ?? []
}
