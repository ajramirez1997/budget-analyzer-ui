import { apiRequest, apiRequestWithMeta, ApiError } from "@/lib/api/client"
import type { User } from "@/features/auth/types/auth-types"
import type { AdminSettingsData, UpdateAppSettingsRequest } from "@/features/admin/types/admin-settings-types"

export type AdminUserInput = Pick<User, "name" | "email" | "role">
export type AdminUsersPagination = {
  page: number
  page_size: number
  total_items: number
  total_pages: number
}
export type AdminUsersPage = {
  users: User[]
  pagination: AdminUsersPagination
}
export type AdminUserCreateResult = {
  user: User
  setup_email_sent: boolean
}
export type AdminUserUpdateResult = {
  user: User
  verification_email_sent: boolean
}

export type AdminUserStatusInput = {
  is_active: boolean
}

type EmptyData = Record<string, never>

/** Type guard: validates the pagination `meta` counters the API must send. */
function isPaginationMeta(value: unknown): value is AdminUsersPagination {
  if (typeof value !== "object" || value === null) {
    return false
  }
  const meta = value as Record<string, unknown>
  return typeof meta.page === "number"
    && Number.isInteger(meta.page)
    && meta.page > 0
    && typeof meta.page_size === "number"
    && Number.isInteger(meta.page_size)
    && meta.page_size >= 1
    && meta.page_size <= 100
    && typeof meta.total_items === "number"
    && Number.isInteger(meta.total_items)
    && meta.total_items >= 0
    && typeof meta.total_pages === "number"
    && Number.isInteger(meta.total_pages)
    && meta.total_pages >= 0
}

/**
 * `GET /admin/users?page=&page_size=` â€” one page of accounts plus the
 * pagination metadata from the envelope's `meta` field; fails loudly when the
 * API omits valid pagination details.
 */
export async function getAdminUsers(
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<AdminUsersPage> {
  const query = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })
  const response = await apiRequestWithMeta<User[]>(`/admin/users?${query}`, { signal })
  if (!isPaginationMeta(response.meta)) {
    throw new ApiError("The server returned invalid pagination details.", 502)
  }
  return { users: response.data, pagination: response.meta }
}

/** `GET /admin/users/:id` â€” a single managed account by UUID. */
export function getAdminUser(id: string, signal?: AbortSignal): Promise<User> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}`, { signal })
}

/**
 * `POST /admin/users` â€” creates the account; the API generates the initial
 * credential and emails a setup link (`setup_email_sent` reports delivery).
 */
export function createAdminUser(
  user: AdminUserInput,
  csrfToken: string,
): Promise<AdminUserCreateResult> {
  return apiRequest("/admin/users", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(user),
  })
}

/**
 * `PATCH /admin/users/:id` â€” updates name/email/role; an email change triggers
 * re-verification (`verification_email_sent` reports delivery).
 */
export function updateAdminUser(
  id: string,
  user: AdminUserInput,
  csrfToken: string,
): Promise<AdminUserUpdateResult> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(user),
  })
}

/**
 * `POST /admin/users/:id/restore` â€” reactivates a pending-deletion account,
 * restoring its original email. Fails if the email was re-registered.
 */
export function restoreAdminUser(id: string, csrfToken: string): Promise<unknown> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}/restore`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `DELETE /admin/users/:id/purge` â€” permanently erases a pending-deletion
 * account and all its data (bypasses the 60-day window).
 */
export function purgeAdminUser(id: string, csrfToken: string): Promise<unknown> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}/purge`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `DELETE /admin/users/:id` â€” removes the account and revokes its sessions;
 * the API refuses self-deletion or removing the last administrator (403).
 */
export function deleteAdminUser(id: string, csrfToken: string): Promise<EmptyData> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `PATCH /admin/users/:id/status` â€” toggles sign-in access; the API refuses
 * deactivating yourself or the last active administrator (403).
 */
export function setAdminUserActive(
  id: string,
  status: AdminUserStatusInput,
  csrfToken: string,
): Promise<User> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(status),
  })
}

/** `GET /admin/settings` — the admin-editable app settings. */
export async function getAppSettings(signal?: AbortSignal): Promise<AdminSettingsData> {
  return apiRequest<AdminSettingsData>("/admin/settings", { signal })
}

/** `PATCH /admin/settings` — updates the app settings. */
export async function updateAppSettings(
  payload: UpdateAppSettingsRequest,
  csrfToken: string,
): Promise<AdminSettingsData> {
  return apiRequest<AdminSettingsData>("/admin/settings", {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
}
