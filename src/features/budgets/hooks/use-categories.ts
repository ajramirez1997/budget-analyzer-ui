import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { getCategories, getCategory, createCategory, updateCategory, deleteCategory } from "@/features/budgets/api/budget-api"
import type { CreateCategoryRequest, UpdateCategoryRequest } from "@/features/budgets/types/budget-types"

/** Queries all categories (including archived ones). */
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  })
}

/** Queries one category by UUID; disabled until an id is available. */
export function useCategory(id: string) {
  return useQuery({
    queryKey: ["categories", id],
    queryFn: () => getCategory(id),
    enabled: !!id,
  })
}

/** Creates a category; invalidates the category list and dashboard breakdown. */
export function useCreateCategory(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCategoryRequest) => createCategory(data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Updates a category; invalidates the category list and dashboard breakdown. */
export function useUpdateCategory(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCategoryRequest }) => updateCategory(id, data, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

/** Deletes (or archives) a category; invalidates the category list and dashboard breakdown. */
export function useDeleteCategory(csrfToken: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id, csrfToken),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}