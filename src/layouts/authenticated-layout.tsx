import { useState } from "react"
import {
  ChevronDown,
  LogOut,
  MailCheck,
  Menu,
  Moon,
  Sun,
  UserRound,
} from "lucide-react"
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Brand } from "@/components/shared/brand"
import { Breadcrumbs } from "@/components/shared/breadcrumbs"
import { SidebarNav } from "@/components/shared/sidebar-nav"
import { IconButtonWithTooltip } from "@/components/shared/icon-button-with-tooltip"
import { NotificationBell } from "@/components/shared/notification-bell"
import { useBreadcrumbs } from "@/app/use-breadcrumbs"
import { useTheme } from "@/app/use-theme"
import type { Theme } from "@/app/theme-context"
import {
  useLogout,
  useRequestEmailVerification,
} from "@/features/auth/hooks/use-auth"
import { useCurrentUser } from "@/features/auth/hooks/use-current-user"
import { BudgetSelectionProvider } from "@/features/budgets/hooks/use-budget-selection"
import type { User } from "@/features/auth/types/auth-types"
import { ApiError } from "@/lib/api/client"
import { displayNameForUser, initialsFromName } from "@/lib/auth/user-initials"

/**
 * Shell for every workspace screen: sidebar, breadcrumbs, and the routed page,
 * wrapped in the workspace-wide budget selection (the header switcher writes
 * it, pages read it). Mirrors Laravel's `auth` middleware (pending session
 * resolves to a redirect to /login; other failures offer a retry) and the
 * `verified` middleware (unverified accounts are held at the verification gate
 * instead of entering).
 */
export function AuthenticatedLayout() {
  return (
    <BudgetSelectionProvider>
      <AuthenticatedLayoutShell />
    </BudgetSelectionProvider>
  )
}

/** Sidebar, breadcrumbs header, and routed page for a signed-in account. */
function AuthenticatedLayoutShell() {
  const currentUser = useCurrentUser()
  const signOut = useLogout()
  const navigate = useNavigate()
  const breadcrumbs = useBreadcrumbs()
  const [sessionMessage, setSessionMessage] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Signs out and returns to /login; failures surface as an inline alert.
  const handleSignOut = () => {
    setSessionMessage(null)
    signOut.mutate(undefined, {
      onSuccess: () => navigate("/login", { replace: true }),
      onError: (error) => {
        setSessionMessage(error.message)
      },
    })
  }

  if (currentUser.isPending) {
    return <div className="grid min-h-svh place-items-center text-sm text-muted-foreground">Checking your session...</div>
  }

  if (currentUser.isError) {
    if (currentUser.error instanceof ApiError && currentUser.error.status === 401) {
      return <Navigate to="/login" replace />
    }

    return (
      <main className="mx-auto grid min-h-svh max-w-lg content-center gap-4 px-5">
        <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
          {currentUser.error.message}
        </Alert>
        <Button type="button" variant="outline" onClick={() => void currentUser.refetch()}>
          Retry connection
        </Button>
      </main>
    )
  }

  if (!currentUser.data) {
    return <Navigate to="/login" replace />
  }

  // Matches the Laravel app's `verified` middleware: an authenticated account
  // with an unconfirmed email may not use the workspace until it verifies.
  if (!currentUser.data.email_verified) {
    return (
      <PendingVerificationGate
        user={currentUser.data}
        onSignOut={() =>
          signOut.mutate(undefined, {
            onSuccess: () => navigate("/login", { replace: true }),
          })
        }
        signOutPending={signOut.isPending}
      />
    )
  }

  const displayName = displayNameForUser(currentUser.data)
  const initials = initialsFromName(displayName)

  // Closes the mobile drawer after a navigation or action inside it.
  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="border-b border-border bg-card px-4 py-3 sm:px-6 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-b-0 lg:border-r lg:px-5 lg:py-4">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <Brand />
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-10 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 p-0">
              <SheetHeader className="border-b border-border px-4 py-3">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <Brand />
              </SheetHeader>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                <SidebarNav onNavigate={closeMobileMenu} />
              </div>
              <div className="border-t border-border p-3">
                {sessionMessage && (
                  <Alert className="mb-3 border-destructive/25 bg-destructive/5 text-destructive">
                    {sessionMessage}
                  </Alert>
                )}
                <AccountMenu
                  displayName={displayName}
                  initials={initials}
                  pending={signOut.isPending}
                  onSignOut={handleSignOut}
                  onNavigate={closeMobileMenu}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
        <nav
          className="mt-6 hidden flex-col gap-1 lg:flex"
          aria-label="Main navigation"
        >
          <SidebarNav />
        </nav>
        <div className="mt-auto hidden border-t border-border pt-4 lg:block">
          {sessionMessage && (
            <Alert className="mb-3 border-destructive/25 bg-destructive/5 text-destructive">
              {sessionMessage}
            </Alert>
          )}
          <AccountMenu
            displayName={displayName}
            initials={initials}
            pending={signOut.isPending}
            onSignOut={handleSignOut}
            onNavigate={closeMobileMenu}
          />
        </div>
      </aside>
      <main className="min-w-0">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border bg-background/95 px-4 transition-[width,height] ease-linear sm:px-8">
          <Breadcrumbs breadcrumbs={breadcrumbs} />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
          </div>
        </header>
        <div className="mx-auto max-w-7xl">
          {sessionMessage && (
            <Alert className="mb-6 border-destructive/25 bg-destructive/5 text-destructive lg:hidden">
              {sessionMessage}
            </Alert>
          )}
          <Outlet context={currentUser.data} />
        </div>
      </main>
    </div>
  )
}

/**
 * Holds unverified accounts outside the workspace until they confirm their
 * email; offers a resend button and sign-out.
 */
function PendingVerificationGate({
  user,
  onSignOut,
  signOutPending,
}: {
  user: User
  onSignOut: () => void
  signOutPending: boolean
}) {
  const request = useRequestEmailVerification()

  return (
    <main className="grid min-h-svh place-items-center px-4 py-8">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-5 p-4 text-center sm:p-7">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <MailCheck size={22} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Verify your email address</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Before you can use the Budget Analyzer, confirm your email address by clicking the
              link we sent to{" "}
              <span className="font-medium text-foreground">{user.email}</span>.
            </p>
          </div>
          {request.isSuccess && (
            <Alert className="border-primary/25 bg-accent text-accent-foreground">
              {request.data.sent
                ? "A new verification link has been sent to the email address you provided during registration."
                : "This email address is already verified. Refresh to continue."}
            </Alert>
          )}
          {request.isError && (
            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              {request.error.message}
            </Alert>
          )}
          <Button
            type="button"
            className="h-11 w-full"
            disabled={request.isPending}
            onClick={() => request.mutate()}
          >
            {request.isPending ? "Sending..." : "Resend verification email"}
          </Button>
          <button
            type="button"
            className="mx-auto block text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
            onClick={onSignOut}
            disabled={signOutPending}
          >
            {signOutPending ? "Signing out..." : "Log out"}
          </button>
        </CardContent>
      </Card>
    </main>
  )
}

/** Account dropdown with the user's avatar/initials, profile link, and sign-out. */
function AccountMenu({
  displayName,
  initials,
  pending,
  onSignOut,
  onNavigate,
}: {
  displayName: string
  initials: string
  pending: boolean
  onSignOut: () => void
  onNavigate: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="h-auto w-full justify-start gap-3 p-2 text-left hover:bg-muted data-[state=open]:bg-muted"
          aria-label={`Account menu for ${displayName}`}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft-accent text-sm font-semibold text-accent-foreground">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-foreground">{displayName}</span>
          </span>
          <ChevronDown
            size={16}
            className="text-muted-foreground"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="mb-2 w-56">
        <DropdownMenuLabel>
          <span className="block truncate">{displayName}</span>
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Account settings</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <NavLink to="/profile" onClick={onNavigate}>
            <UserRound aria-hidden="true" />
            Settings
          </NavLink>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={onSignOut}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut aria-hidden="true" />
          {pending ? "Signing out..." : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Header button that cycles the theme light → dark → system. The icon shows
 * the sun in dark mode and the moon in light mode, and the aria-label names
 * what the next click switches to.
 */
function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const nextTheme: Theme = theme === "light" ? "dark" : theme === "dark" ? "system" : "light"
  const actionLabel =
    nextTheme === "dark"
      ? "Switch to dark theme"
      : nextTheme === "system"
        ? "Switch to system theme"
        : "Switch to light theme"

  return (
    <IconButtonWithTooltip
      label={actionLabel}
      variant="outline"
      className="size-9"
      onClick={() => setTheme(nextTheme)}
    >
      {resolvedTheme === "dark" ? (
        <Sun aria-hidden="true" />
      ) : (
        <Moon aria-hidden="true" />
      )}
    </IconButtonWithTooltip>
  )
}