import { useState } from "react"
import { Link, Navigate, useLocation, useOutletContext } from "react-router-dom"
import { ChevronLeft, ChevronRight, Pencil, Plus, Power, Trash2 } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  useAdminUsers,
  useDeleteAdminUser,
  usePurgeAdminUser,
  useRestoreAdminUser,
  useSetAdminUserActive,
} from "@/features/admin/hooks/use-admin-users"
import { AdminSettingsCard } from "@/features/admin/components/admin-settings-card"
import type { User } from "@/features/auth/types/auth-types"
import { ApiError } from "@/lib/api/client"

type UserAction = {
  user: User
  action: "delete" | "activate" | "deactivate" | "restore" | "purge"
}

/**
 * Admin user directory: paginated table/cards with delete and
 * activate/deactivate via a confirmation dialog, plus page-size controls.
 * Non-admins are redirected out, mirroring the API's admin-only endpoint.
 */
export function UsersPage() {
  const currentUser = useOutletContext<User>()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const users = useAdminUsers(page, pageSize, currentUser.role === "admin")
  const deleteUser = useDeleteAdminUser()
  const restoreUser = useRestoreAdminUser()
  const purgeUser = usePurgeAdminUser()
  const setUserActive = useSetAdminUserActive()
  const location = useLocation()
  const [pendingAction, setPendingAction] = useState<UserAction | null>(null)
  const initialMessage = (location.state as { successMessage?: string } | null)?.successMessage
  const [successMessage, setSuccessMessage] = useState<string | null>(initialMessage ?? null)
  const totalItems = users.data?.pagination.total_items ?? 0
  const totalPages = Math.max(users.data?.pagination.total_pages ?? 1, 1)
  const isActionPending = deleteUser.isPending || setUserActive.isPending || restoreUser.isPending || purgeUser.isPending

  if (currentUser.role !== "admin") {
    return <Navigate to="/dashboard" replace />
  }

  // Opens the confirmation dialog for the chosen user action.
  const handleAction = (user: User, action: UserAction["action"]) => {
    setPendingAction({ user, action })
  }

  // Runs the pending action once confirmed, reports the outcome, and steps
  // back a page when deleting the last row of a page beyond the first.
  const confirmAction = () => {
    if (!pendingAction || isActionPending) {
      return
    }

    const { user, action } = pendingAction
    const onSuccess = () => {
      setPendingAction(null)
      setSuccessMessage(
        action === "delete"
          ? "User deleted."
          : action === "restore"
            ? "Account restored Ã¢â‚¬â€ the user can sign in again."
            : action === "purge"
              ? "Account permanently erased."
              : action === "activate"
                ? "User activated."
                : "User deactivated.",
      )
      if (action === "delete" && users.data?.users.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1)
      }
    }

    if (action === "delete") {
      deleteUser.mutate(user.id, { onSuccess })
      return
    }

    if (action === "restore") {
      restoreUser.mutate(user.id, { onSuccess })
      return
    }

    if (action === "purge") {
      purgeUser.mutate(user.id, { onSuccess })
      return
    }

    setUserActive.mutate(
      { id: user.id, status: { is_active: action === "activate" } },
      { onSuccess },
    )
  }

  // Closes the dialog unless a mutation is still in flight.
  const cancelAction = () => {
    if (!isActionPending) {
      setPendingAction(null)
    }
  }

  // Locale-aware medium date for the "Created" column.
  const formatCreatedAt = (value: string) =>
    new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value))

  return (
    <div className="space-y-6 sm:space-y-8">
      <AdminSettingsCard />

      <section className="space-y-4 sm:flex sm:items-end sm:justify-between sm:space-y-0">
        <div>
          <p className="text-sm font-medium text-primary">Maintenance</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">Users</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Manage accounts, access roles, and verification status.
          </p>
        </div>
        <Button asChild className="h-11 w-full sm:w-auto">
          <Link to="/maintenance/users/new">
            <Plus aria-hidden="true" />
            Create user
          </Link>
        </Button>
      </section>

      {successMessage && (
        <Alert className="border-primary/25 bg-accent text-accent-foreground" aria-live="polite">
          {successMessage}
        </Alert>
      )}
      {deleteUser.isError && (
        <Alert className="border-destructive/25 bg-destructive/5 text-destructive" role="alert">
          {deleteUser.error instanceof ApiError && deleteUser.error.status === 403
            ? "The API rejected this deletion. You cannot delete yourself or the last administrator."
            : deleteUser.error.message}
        </Alert>
      )}
      {setUserActive.isError && (
        <Alert className="border-destructive/25 bg-destructive/5 text-destructive" role="alert">
          {setUserActive.error instanceof ApiError && setUserActive.error.status === 403
            ? "The API rejected this status change. You cannot deactivate yourself or the last active administrator."
            : setUserActive.error.message}
        </Alert>
      )}

      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) {
            cancelAction()
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.action === "delete"
                ? "Delete this user?"
                : pendingAction?.action === "activate"
                  ? "Activate this user?"
                  : "Deactivate this user?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.action === "delete"
                ? `This permanently deletes ${pendingAction.user.name} and revokes their sessions. This cannot be undone.`
                : pendingAction?.action === "activate"
                  ? `${pendingAction.user.name} will be able to sign in again.`
                  : `${pendingAction?.user.name} will lose access immediately, and their active sessions will be revoked. You can activate the account later.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline" disabled={isActionPending}>
                Cancel
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                type="button"
                variant={pendingAction?.action === "activate" ? "default" : "destructive"}
                disabled={isActionPending}
                onClick={confirmAction}
              >
                {isActionPending
                  ? "Saving..."
                  : pendingAction?.action === "delete"
                    ? "Delete user"
                    : pendingAction?.action === "activate"
                      ? "Activate user"
                      : "Deactivate user"}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="font-semibold">User directory</h2>
          <p className="text-sm text-muted-foreground">
            {users.data
              ? `${totalItems} account${totalItems === 1 ? "" : "s"}`
              : "Accounts managed through the Rust API"}
          </p>
        </div>

        {users.isPending && (
          <Card>
            <CardContent className="p-5 text-sm text-muted-foreground">Loading users...</CardContent>
          </Card>
        )}
        {users.isError && (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-6">
              <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
                {users.error.message}
              </Alert>
              <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" onClick={() => void users.refetch()}>
                Try again
              </Button>
            </CardContent>
          </Card>
        )}
        {users.data && users.data.users.length === 0 && totalItems === 0 && (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="font-medium">No users yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a user to begin managing accounts.
              </p>
            </CardContent>
          </Card>
        )}
        {users.data && users.data.users.length === 0 && totalItems > 0 && (
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="text-sm text-muted-foreground">There are no users on this page.</p>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:w-auto"
                onClick={() => setPage((currentPage) => Math.max(currentPage - 1, 1))}
              >
                Go to previous page
              </Button>
            </CardContent>
          </Card>
        )}
        {users.data && users.data.users.length > 0 && (
          <>
            <div className="grid gap-3 lg:hidden">
              {users.data.users.map((user) => (
                <article key={user.id} className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{user.name}</h3>
                      <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
                      {user.role}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Account status</dt>
                      <dd className={user.is_active ? "mt-1 font-medium text-primary" : "mt-1 font-medium text-destructive"}>
                        {user.is_active ? "Active" : "Inactive"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Email status</dt>
                      <dd className={user.email_verified ? "mt-1 font-medium text-primary" : "mt-1 font-medium text-muted-foreground"}>
                        {user.email_verified ? "Verified" : "Needs verification"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Created</dt>
                      <dd className="mt-1 font-medium">{formatCreatedAt(user.created_at)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 border-t border-border pt-4">
                    <UserActions
                      user={user}
                      currentUserId={currentUser.id}
                      isActionPending={isActionPending}
                      onDelete={(target) => handleAction(target, "delete")}
                      onToggleActive={(target) => handleAction(target, target.is_active ? "deactivate" : "activate")}
                    />
                  </div>
                </article>
              ))}
            </div>

            <Card className="hidden lg:block">
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                      <th scope="col" className="px-4 py-3 font-medium">User</th>
                      <th scope="col" className="px-4 py-3 font-medium">Role</th>
                      <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th scope="col" className="px-4 py-3 font-medium">Email status</th>
                      <th scope="col" className="px-4 py-3 font-medium">Created</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.data.users.map((user) => (
                      <tr key={user.id} className="border-b border-border/70 last:border-0">
                        <td className="max-w-64 px-4 py-4">
                          <p className="truncate font-medium">{user.name}</p>
                          <p className="mt-1 break-all text-xs text-muted-foreground">{user.email}</p>
                        </td>
                        <td className="px-4 py-4 capitalize">{user.role}</td>
                        <td className="px-4 py-4">
                          <span className={user.is_active ? "font-medium text-primary" : "font-medium text-destructive"}>
                            {user.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={user.email_verified ? "text-primary" : "text-muted-foreground"}>
                            {user.email_verified ? "Verified" : "Needs verification"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                          {formatCreatedAt(user.created_at)}
                        </td>
                        <td className="px-4 py-4">
                          <UserActions
                            user={user}
                            currentUserId={currentUser.id}
                            isActionPending={isActionPending}
                            onDelete={(target) => handleAction(target, "delete")}
                            onToggleActive={(target) => handleAction(target, target.is_active ? "deactivate" : "activate")}
                            compact
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}

        {users.data && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {totalItems === 0
                ? "Showing 0 users"
                : users.data.users.length === 0
                  ? `Showing 0 of ${totalItems} users`
                  : `Showing ${(page - 1) * pageSize + 1}Ã¢â‚¬â€œ${Math.min(page * pageSize, totalItems)} of ${totalItems} users`}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="users-page-size" className="text-sm text-muted-foreground">
                Rows
              </label>
              <select
                id="users-page-size"
                className="h-11 rounded-lg border border-input bg-background px-2 text-sm text-foreground"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value))
                  setPage(1)
                  setPendingAction(null)
                }}
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <div className="ml-auto flex items-center gap-1 sm:ml-0 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11"
                  aria-label="Previous page"
                  disabled={page <= 1 || users.isFetching}
                  onClick={() => {
                    setPage((currentPage) => Math.max(currentPage - 1, 1))
                    setPendingAction(null)
                  }}
                >
                  <ChevronLeft aria-hidden="true" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>
                <span className="min-w-16 text-center text-sm text-muted-foreground">
                  {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11"
                  aria-label="Next page"
                  disabled={page >= totalPages || users.isFetching}
                  onClick={() => {
                    setPage((currentPage) => Math.min(currentPage + 1, totalPages))
                    setPendingAction(null)
                  }}
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

/**
 * Edit / activate / delete controls for one user row. An admin can never
 * delete or deactivate their own account, mirroring the API's 403 responses.
 */
function UserActions({
  user,
  currentUserId,
  isActionPending,
  onDelete,
  onToggleActive,
  compact = false,
}: {
  user: User
  currentUserId: string
  isActionPending: boolean
  onDelete: (user: User) => void
  onToggleActive: (user: User) => void
  compact?: boolean
}) {
  const canManageAccount = user.id !== currentUserId

  return (
    <div className={compact ? "flex justify-end gap-2" : "flex flex-wrap gap-2"}>
      <Button
        asChild
        variant="outline"
        className={compact ? "h-9" : "h-11 flex-1"}
      >
        <Link to={`/maintenance/users/${encodeURIComponent(user.id)}/edit`}>
          <Pencil aria-hidden="true" />
          Edit
        </Link>
      </Button>
      <Button
        type="button"
        variant={user.is_active ? "outline" : "secondary"}
        className={compact ? "h-9" : "h-11 flex-1"}
        disabled={!canManageAccount || isActionPending}
        title={canManageAccount ? undefined : "You cannot change your own account status."}
        onClick={() => onToggleActive(user)}
      >
        <Power aria-hidden="true" />
        {user.is_active ? "Deactivate" : "Activate"}
      </Button>
      <Button
        type="button"
        variant="destructive"
        className={compact ? "h-9" : "h-11 flex-1"}
        disabled={!canManageAccount || isActionPending}
        title={canManageAccount ? undefined : "You cannot delete your own account."}
        onClick={() => onDelete(user)}
      >
        <Trash2 aria-hidden="true" />
        Delete
      </Button>
    </div>
  )
}
