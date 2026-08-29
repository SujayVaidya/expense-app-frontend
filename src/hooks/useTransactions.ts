import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryKeys, invalidateLedgerDependentQueries } from '@/lib/query-client';
import type { PaginatedResult, Transaction, TransactionType } from '@/types/api';

export interface TransactionFilters {
  dateFrom?: string;
  dateTo?: string;
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
  merchant?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.transactions.list(filters),
    queryFn: () =>
      apiRequest<PaginatedResult<Transaction>>('/transactions', {
        query: { ...filters, page: filters.page ?? 1, pageSize: filters.pageSize ?? 25 },
      }),
  });
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.transactions.detail(id ?? ''),
    queryFn: () => apiRequest<Transaction>(`/transactions/${id}`),
    enabled: !!id,
  });
}

/** Mirrors the API's discriminated-union create schema — see expense-app-backend/src/modules/transactions/transactions.schema.ts. */
export type CreateTransactionInput =
  | {
      type: 'INCOME' | 'EXPENSE' | 'REFUND';
      accountId: string;
      amount: string;
      transactionDate: string;
      merchant?: string;
      categoryId?: string;
      description?: string;
      notes?: string;
    }
  | {
      type: 'TRANSFER';
      accountId: string;
      toAccountId: string;
      amount: string;
      transactionDate: string;
      description?: string;
      notes?: string;
    }
  | {
      type: 'DEBT_PAYMENT';
      accountId: string;
      loanId: string;
      amount: string;
      principal: string;
      interest: string;
      transactionDate: string;
      description?: string;
      notes?: string;
    };

export function useCreateTransaction() {
  return useMutation({
    mutationFn: (input: CreateTransactionInput) =>
      apiRequest<Transaction>('/transactions', { method: 'POST', body: input }),
    onSuccess: () => invalidateLedgerDependentQueries(),
  });
}

export interface UpdateTransactionInput {
  amount?: string;
  transactionDate?: string;
  description?: string | null;
  merchant?: string | null;
  categoryId?: string | null;
  notes?: string | null;
  principal?: string;
  interest?: string;
}

export function useUpdateTransaction(id: string) {
  return useMutation({
    mutationFn: (input: UpdateTransactionInput) =>
      apiRequest<Transaction>(`/transactions/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => invalidateLedgerDependentQueries(),
  });
}

export function useDeleteTransaction() {
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/transactions/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateLedgerDependentQueries(),
  });
}
