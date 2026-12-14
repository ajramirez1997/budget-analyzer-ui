import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuthContext } from "@/features/auth/hooks/auth-context"
import { useSessionGuard } from "@/features/auth/hooks/use-session-guard"
import {
  getAppSettings,
  updateAppSettings,
} from "@/features/admin/api/admin-users-api"
import type { UpdateAppSettingsRequest } from "@/features/admin/types/admin-settings-types"

/** The admin-editable app settings. */
export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: ({ signal }) => getAppSettings(signal),
  })
}

/** Persists new setting values; refreshes the settings cache on success. */
export function useUpdateAdminSettings() {
  const queryClient = useQueryClient()
  const { requireCsrfToken } = useAuthContext()
  const handleSessionError = useSessionGuard()

  return useMutation({
    mutationFn: (payload: UpdateAppSettingsRequest) =>
      updateAppSettings(payload, requireCsrfToken()),
    onError: handleSessionError,
    onSuccess: (data) => {
      queryClient.setQueryData(["admin", "settings"], data)
    },
  })
}
