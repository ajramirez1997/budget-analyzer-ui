import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import { useSessionGuard } from "@/features/auth/hooks/use-session-guard"
import {
  createAdminUser,
  deleteAdminUser,
  getAdminUser,
  getAdminUsers,
  purgeAdminUser,
  restoreAdminUser,
  setAdminUserActive,
  updateAdminUser,
  type AdminUserInput,
  type AdminUserStatusInput,
} from "@/features/admin/api/admin-users-api"

/** Cache key for the paginated user directory (page/size appended per query). */
export const adminUsersQueryKey = ["admin", "users"] as const
/** Cache key prefix for a single managed user (id appended per query). */
export const adminUserQueryKey = ["admin", "user"] as const

/**
 * Queries one page of the admin user directory. A 401 from any admin fetch
 * clears the session, since admin access dies with the session.
 */
export function useAdminUsers(page: number, pageSize: number, enabled = true) {
  const handleSessionError = useSessionGuard()

  return useQuery({
    queryKey: [...adminUsersQueryKey, page, pageSize],
    queryFn: async ({ signal }) => {
      try {
        return await getAdminUsers(page, pageSize, signal)
      } catch (error) {
        if (error instanceof Error) {
          handleSessionError(error)
        }
        throw error
      }
    },
    retry: false,
    enabled,
  })
}

/** Queries one managed user by UUID; disabled until a usable id is provided. */
export function useAdminUser(id: string | undefined, enabled = true) {
  const handleSessionError = useSessionGuard()

  return useQuery({
    queryKey: [...adminUserQueryKey, id],
    queryFn: async ({ signal }) => {
      if (!id) {
        throw new Error("A user ID is required to load user details.")
      }
      try {
        return await getAdminUser(id, signal)
      } catch (error) {
        if (error instanceof Error) {
          handleSessionError(error)
        }
        throw error
      }
    },
    retry: false,
    enabled: enabled && Boolean(id),
  })
}

/** Mutates `POST /admin/users`; refreshes the user directory. */
export function useCreateAdminUser() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (user: AdminUserInput) => createAdminUser(user, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUsersQueryKey }),
  })
}

/** Mutates `PATCH /admin/users/:id`; refreshes the directory and that user's detail cache. */
export function useUpdateAdminUser() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: ({ id, user }: { id: string; user: AdminUserInput }) =>
      updateAdminUser(id, user, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: async (_result, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminUsersQueryKey }),
        queryClient.invalidateQueries({ queryKey: [...adminUserQueryKey, variables.id] }),
      ])
    },
  })
}

/** Mutates `DELETE /admin/users/:id`; refreshes the directory and drops the user's detail cache. */
export function useDeleteAdminUser() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (id: string) => deleteAdminUser(id, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: async (_result, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminUsersQueryKey }),
        queryClient.removeQueries({ queryKey: [...adminUserQueryKey, id] }),
      ])
    },
  })
}

/** Mutates `PATCH /admin/users/:id/status`; refreshes the directory and that user's detail cache. */
export function useSetAdminUserActive() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AdminUserStatusInput }) =>
      setAdminUserActive(id, status, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: async (_result, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminUsersQueryKey }),
        queryClient.invalidateQueries({ queryKey: [...adminUserQueryKey, variables.id] }),
      ])
    },
  })
}

/** Mutates `POST /admin/users/:id/restore`; reactivates a pending-deletion account. */
export function useRestoreAdminUser() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (id: string) => restoreAdminUser(id, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminUsersQueryKey })
    },
  })
}

/** Mutates `DELETE /admin/users/:id/purge`; permanently erases a pending-deletion account. */
export function usePurgeAdminUser() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (id: string) => purgeAdminUser(id, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: async (_result, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminUsersQueryKey }),
        queryClient.removeQueries({ queryKey: [...adminUserQueryKey, id] }),
      ])
    },
  })
}
