import { apiRequest } from "@/lib/api/client"
import type {
  RecurringCreateRequest,
  RecurringRule,
  RecurringUpdateRequest,
  UpcomingRecurringData,
} from "@/features/recurring/types/recurring-types"

/** `GET /recurring` — every recurring expense rule for the account. */
export async function getRecurringRules(): Promise<RecurringRule[]> {
  return apiRequest<RecurringRule[]>("/recurring")
}

/**
 * `GET /recurring/upcoming` — rules due within the next 5 days plus the ones
 * already overdue. Polled by the header bell and the dashboard strip.
 */
export async function getUpcomingRecurring(signal?: AbortSignal): Promise<UpcomingRecurringData> {
  return apiRequest<UpcomingRecurringData>("/recurring/upcoming", { signal })
}

/** `POST /recurring` — creates a rule; `start_date` is required on create only. */
export async function createRecurringRule(
  data: RecurringCreateRequest,
  csrfToken: string,
): Promise<RecurringRule> {
  return apiRequest<RecurringRule>("/recurring", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `PATCH /recurring/:id` — updates a rule's schedule; the start date is fixed. */
export async function updateRecurringRule(
  id: string,
  data: RecurringUpdateRequest,
  csrfToken: string,
): Promise<RecurringRule> {
  return apiRequest<RecurringRule>(`/recurring/${id}`, {
    method: "PATCH",
    headers: { "X-CSRF-Token": csrfToken },
    body: JSON.stringify(data),
  })
}

/** `DELETE /recurring/:id` — removes a rule without touching past expenses. */
export async function deleteRecurringRule(id: string, csrfToken: string): Promise<void> {
  return apiRequest<void>(`/recurring/${id}`, {
    method: "DELETE",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `POST /recurring/:id/pause` — stops the rule from running until resumed. */
export async function pauseRecurringRule(id: string, csrfToken: string): Promise<RecurringRule> {
  return apiRequest<RecurringRule>(`/recurring/${id}/pause`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `POST /recurring/:id/resume` — reactivates a paused rule. */
export async function resumeRecurringRule(id: string, csrfToken: string): Promise<RecurringRule> {
  return apiRequest<RecurringRule>(`/recurring/${id}/resume`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/**
 * `POST /recurring/:id/skip` — pushes the next occurrence out one cycle
 * without recording an expense.
 */
export async function skipRecurringOccurrence(id: string, csrfToken: string): Promise<RecurringRule> {
  return apiRequest<RecurringRule>(`/recurring/${id}/skip`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}

/** `POST /recurring/:id/run-now` — records the next occurrence immediately. */
export async function runRecurringNow(id: string, csrfToken: string): Promise<RecurringRule> {
  return apiRequest<RecurringRule>(`/recurring/${id}/run-now`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  })
}
