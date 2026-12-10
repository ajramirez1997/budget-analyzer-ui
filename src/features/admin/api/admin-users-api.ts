import { apiRequest, apiRequestWithMeta, ApiError } from "@/lib/api/client"
import type { User } from "@/features/auth/types/auth-types"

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
 * `GET /admin/users?page=&page_size=` — one page of accounts plus the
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

/** `GET /admin/users/:id` — a single managed account by UUID. */
export function getAdminUser(id: string, signal?: AbortSignal): Promise<User> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}`, { signal })
}

/**
 * `POST /admin/users` — creates the account; the API generates the initial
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
 * `PATCH /admin/users/:id` — updates name/email/role; an email change triggers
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
 * `DELETE /admin/users/:id` — removes the account and revokes its sessions;
 * the API refuses self-deletion or removing the last administrator (403).
 */
export function deleteAdminUser(id: string, csrfToken: string): Promise<EmptyData> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `PATCH /admin/users/:id/status` — toggles sign-in access; the API refuses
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
