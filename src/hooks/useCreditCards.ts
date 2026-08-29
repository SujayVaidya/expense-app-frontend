import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { CreditCard } from '@/types/api';

export function useCreditCards() {
  return useQuery({
    queryKey: queryKeys.creditCards.all,
    queryFn: () => apiRequest<CreditCard[]>('/credit-cards'),
  });
}

export function useCreditCard(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.creditCards.detail(id ?? ''),
    queryFn: () => apiRequest<CreditCard>(`/credit-cards/${id}`),
    enabled: !!id,
  });
}

export interface CreateCreditCardInput {
  name: string;
  institution?: string;
  creditLimit: string;
  statementDate: number;
  paymentDueDate: number;
  minimumPaymentPercentage?: number;
  openingOutstanding?: string;
}

export function useCreateCreditCard() {
  return useMutation({
    mutationFn: (input: CreateCreditCardInput) =>
      apiRequest<CreditCard>('/credit-cards', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.creditCards.all }),
  });
}

export interface UpdateCreditCardInput {
  name?: string;
  institution?: string | null;
  creditLimit?: string;
  statementDate?: number;
  paymentDueDate?: number;
  minimumPaymentPercentage?: number | null;
  isActive?: boolean;
}

export function useUpdateCreditCard(id: string) {
  return useMutation({
    mutationFn: (input: UpdateCreditCardInput) =>
      apiRequest<CreditCard>(`/credit-cards/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.creditCards.all }),
  });
}
