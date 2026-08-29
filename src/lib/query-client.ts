import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-error';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // Don't retry on client errors (4xx) — retrying a validation/auth
        // failure just wastes time and delays showing the real error.
        if (error instanceof ApiError && error.statusCode >= 400 && error.statusCode < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

/** Central place every module's query keys are namespaced from, to keep invalidation consistent. */
export const queryKeys = {
  accounts: {
    all: ['accounts'] as const,
    list: <T>(filters?: T) => ['accounts', 'list', filters] as const,
    detail: (id: string) => ['accounts', 'detail', id] as const,
  },
  categories: {
    all: ['categories'] as const,
    list: <T>(filters?: T) => ['categories', 'list', filters] as const,
  },
  transactions: {
    all: ['transactions'] as const,
    list: <T>(filters?: T) => ['transactions', 'list', filters] as const,
    detail: (id: string) => ['transactions', 'detail', id] as const,
  },
  creditCards: {
    all: ['creditCards'] as const,
    detail: (id: string) => ['creditCards', 'detail', id] as const,
  },
  loans: {
    all: ['loans'] as const,
    detail: (id: string) => ['loans', 'detail', id] as const,
    schedule: (id: string) => ['loans', 'schedule', id] as const,
  },
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
    monthly: (year?: number, month?: number) => ['dashboard', 'monthly', year, month] as const,
    categorySpending: (year?: number, month?: number) =>
      ['dashboard', 'categorySpending', year, month] as const,
    netWorth: (date?: string) => ['dashboard', 'netWorth', date] as const,
    netWorthTrend: (months: number) => ['dashboard', 'netWorthTrend', months] as const,
    incomeExpenseTrend: (months: number) => ['dashboard', 'incomeExpenseTrend', months] as const,
    debtTrend: (months: number) => ['dashboard', 'debtTrend', months] as const,
    creditUtilization: ['dashboard', 'creditUtilization'] as const,
  },
};

/** Queries that must refresh after any transaction/account-mutating action — balances and dashboard cards are downstream of the ledger. */
export function invalidateLedgerDependentQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.creditCards.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.loans.all }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ]);
}
