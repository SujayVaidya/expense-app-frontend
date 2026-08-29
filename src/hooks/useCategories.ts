import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { Category, CategoryType } from '@/types/api';

export function useCategories(filters: { type?: CategoryType; includeInactive?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.categories.list(filters),
    queryFn: () =>
      apiRequest<Category[]>('/categories', {
        query: { type: filters.type, includeInactive: filters.includeInactive },
      }),
  });
}

export interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  parentId?: string | null;
}

export function useCreateCategory() {
  return useMutation({
    mutationFn: (input: CreateCategoryInput) =>
      apiRequest<Category>('/categories', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}

export function useUpdateCategory(id: string) {
  return useMutation({
    mutationFn: (input: { name?: string; isActive?: boolean }) =>
      apiRequest<Category>(`/categories/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}
