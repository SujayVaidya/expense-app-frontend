import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { AmortizationRow, Loan } from '@/types/api';

export function useLoans() {
  return useQuery({
    queryKey: queryKeys.loans.all,
    queryFn: () => apiRequest<Loan[]>('/loans'),
  });
}

export function useLoan(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.loans.detail(id ?? ''),
    queryFn: () => apiRequest<Loan>(`/loans/${id}`),
    enabled: !!id,
  });
}

export function useLoanAmortizationSchedule(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.loans.schedule(id ?? ''),
    queryFn: () => apiRequest<AmortizationRow[]>(`/loans/${id}/amortization-schedule`),
    enabled: !!id,
  });
}

export interface CreateLoanInput {
  name: string;
  institution?: string;
  lender: string;
  originalPrincipal: string;
  interestRate: number;
  tenureMonths: number;
  emiAmount: string;
  emiDay: number;
  startDate: string;
}

export function useCreateLoan() {
  return useMutation({
    mutationFn: (input: CreateLoanInput) =>
      apiRequest<Loan>('/loans', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.loans.all }),
  });
}

export interface UpdateLoanInput {
  name?: string;
  institution?: string | null;
  lender?: string;
  interestRate?: number;
  emiAmount?: string;
  emiDay?: number;
  isActive?: boolean;
}

export function useUpdateLoan(id: string) {
  return useMutation({
    mutationFn: (input: UpdateLoanInput) =>
      apiRequest<Loan>(`/loans/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.loans.all }),
  });
}
