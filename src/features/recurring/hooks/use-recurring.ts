import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getRecurringRules,
  getUpcomingRecurring,
  createRecurringRule,
  updateRecurringRule,
  deleteRecurringRule,
  pauseRecurringRule,
  resumeRecurringRule,
  skipRecurringOccurrence,
  runRecurringNow,
} from "@/features/recurring/api/recurring-api"
import type {
  RecurringCreateRequest,
  RecurringUpdateRequest,
} from "@/features/recurring/types/recurring-types"

/** Queries every recurring rule for the account. */
export function useRecurringRules() {
  return useQuery({
    queryKey: ["recurring"],
    queryFn: getRecurringRules,
  })
}

/**
 * Queries the upcoming/overdue recurring rules. The header bell, the dashboard
 * strip, and the recurring page each enable it for themselves, so it is only
 * fetched where it is rendered. Refetches every 30 seconds to keep the badge
 * and dropdown in sync.
 */
export function useUpcomingRecurring(enabled = true) {
  return useQuery({
    queryKey: ["recurring-upcoming"],
    queryFn: ({ signal }) => getUpcomingRecurring(signal),
    enabled,
    refetchInterval: 30_000,
  })
}

/**
 * Mutations invalidate the rule list, the upcoming feed, and the records the
 * recorded expenses land in (transactions + dashboard).
 */
function useRecurringMutation<TVariables, TData>(
  mutationFn: (variables: TVariables, csrfToken: string) => Promise<TData>,
  csrfToken: string,
) {
  const queryClient = useQueryClient()

  return useMutation<TData, Error, TVariables>({
    mutationFn: (variables) => mutationFn(variables, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring"] })
      queryClient.invalidateQueries({ queryKey: ["recurring-upcoming"] })
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Creates a recurring rule. */
export function useCreateRecurringRule(csrfToken: string) {
  return useRecurringMutation(
    (data: RecurringCreateRequest) => createRecurringRule(data, csrfToken),
    csrfToken,
  )
}

/** Updates a recurring rule's schedule. */
export function useUpdateRecurringRule(csrfToken: string) {
  return useRecurringMutation(
    ({ id, data }: { id: string; data: RecurringUpdateRequest }) =>
      updateRecurringRule(id, data, csrfToken),
    csrfToken,
  )
}

/** Deletes a recurring rule. */
export function useDeleteRecurringRule(csrfToken: string) {
  return useRecurringMutation((id: string) => deleteRecurringRule(id, csrfToken), csrfToken)
}

/** Pauses a recurring rule so it stops generating expenses. */
export function usePauseRecurringRule(csrfToken: string) {
  return useRecurringMutation((id: string) => pauseRecurringRule(id, csrfToken), csrfToken)
}

/** Resumes a paused recurring rule. */
export function useResumeRecurringRule(csrfToken: string) {
  return useRecurringMutation((id: string) => resumeRecurringRule(id, csrfToken), csrfToken)
}

/** Skips the next occurrence of a rule, pushing `next_run_at` one cycle out. */
export function useSkipRecurringOccurrence(csrfToken: string) {
  return useRecurringMutation((id: string) => skipRecurringOccurrence(id, csrfToken), csrfToken)
}

/** Records the next occurrence of a rule immediately. */
export function useRunRecurringNow(csrfToken: string) {
  return useRecurringMutation((id: string) => runRecurringNow(id, csrfToken), csrfToken)
}
