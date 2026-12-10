// Base URL of the Rust API; trailing slashes are stripped so path joins stay clean.
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/+$/, "")

export type ApiErrorPayload = {
  success: false
  message: string
  errors: Record<string, string[]>
}

type ApiSuccess<T> = {
  success: true
  message: string
  data: T
  meta: unknown | null
}

/**
 * Error thrown for any failed or malformed API response. Carries the HTTP
 * status, per-field validation messages from the API envelope, and the
 * `x-request-id` header so support can trace the failing request.
 */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>
  readonly requestId?: string

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string[]> = {},
    requestId?: string,
  ) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fieldErrors = fieldErrors
    this.requestId = requestId
  }
}

/** Narrows unknown JSON to a plain object before property access. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/** Extracts a user-facing message and per-field errors from an error envelope, tolerating malformed payloads. */
function readErrorPayload(value: unknown): { message: string; errors: Record<string, string[]> } {
  if (!isRecord(value)) {
    return { message: "The server returned an invalid error response.", errors: {} }
  }

  const message = typeof value.message === "string" ? value.message : "The request failed."
  const errors: Record<string, string[]> = {}
  // Keep only string arrays so field errors can be rendered directly.
  if (isRecord(value.errors)) {
    for (const [field, messages] of Object.entries(value.errors)) {
      if (Array.isArray(messages)) {
        errors[field] = messages.filter((item): item is string => typeof item === "string")
      }
    }
  }
  return { message, errors }
}

/**
 * Performs an authenticated fetch against the Rust API and unwraps the
 * `{success, message, data, meta}` response envelope.
 *
 * Returns `data` plus `meta` (pagination info when present); rejects with
 * {@link ApiError} for network failures, non-JSON responses, HTTP errors, or
 * envelopes that do not report success. Abort signals rethrow untouched so
 * React Query can cancel queries.
 */
export async function apiRequestWithMeta<T>(
  path: string,
  init: RequestInit = {},
): Promise<{ data: T; meta: unknown | null }> {
  const headers = new Headers(init.headers)
  // Default to JSON bodies; callers can still override the header explicitly.
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
      // Session auth relies on cookies, so every request must include them.
      credentials: "include",
    })
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error
    }
    throw new ApiError("Unable to reach the server. Check the connection and try again.", 0)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError(
      "The server returned an unreadable response.",
      response.status,
      {},
      response.headers.get("x-request-id") ?? undefined,
    )
  }

  if (!response.ok) {
    const error = readErrorPayload(payload)
    throw new ApiError(
      error.message,
      response.status,
      error.errors,
      response.headers.get("x-request-id") ?? undefined,
    )
  }

  // The envelope contract: only `success: true` payloads with a `data` key are accepted.
  if (!isRecord(payload) || payload.success !== true || !("data" in payload)) {
    throw new ApiError("The server returned an invalid success response.", response.status)
  }

  const success = payload as ApiSuccess<T>
  return { data: success.data, meta: success.meta ?? null }
}

/**
 * Same as {@link apiRequestWithMeta} but returns only the envelope's `data`,
 * for endpoints without pagination metadata.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await apiRequestWithMeta<T>(path, init)
  return response.data
}
