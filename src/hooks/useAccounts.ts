import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { Account, AccountType } from '@/types/api';

export interface AccountFilters {
  type?: AccountType;
  isActive?: boolean;
}

export function useAccounts(filters: AccountFilters = {}) {
  return useQuery({
    queryKey: queryKeys.accounts.list(filters),
    queryFn: () =>
      apiRequest<Account[]>('/accounts', {
        query: { type: filters.type, isActive: filters.isActive },
      }),
  });
}

export function useAccount(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.accounts.detail(id ?? ''),
    queryFn: () => apiRequest<Account>(`/accounts/${id}`),
    enabled: !!id,
  });
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  institution?: string;
  currency?: string;
  openingBalance: string;
}

export function useCreateAccount() {
  return useMutation({
    mutationFn: (input: CreateAccountInput) =>
      apiRequest<Account>('/accounts', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all }),
  });
}

export interface UpdateAccountInput {
  name?: string;
  institution?: string | null;
  isActive?: boolean;
}

export function useUpdateAccount(id: string) {
  return useMutation({
    mutationFn: (input: UpdateAccountInput) =>
      apiRequest<Account>(`/accounts/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all }),
  });
}

export function useDeactivateAccount() {
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/accounts/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all }),
  });
}
