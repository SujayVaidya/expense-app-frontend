import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import type {
  CategorySpendingRow,
  CreditUtilizationRow,
  DashboardSummary,
  DebtTrendPoint,
  IncomeExpenseTrendPoint,
  MonthlySummaryComparison,
  NetWorthBreakdown,
  NetWorthTrendPoint,
} from '@/types/api';

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: () => apiRequest<DashboardSummary>('/dashboard/summary'),
  });
}

export function useMonthlySummary(year?: number, month?: number) {
  return useQuery({
    queryKey: queryKeys.dashboard.monthly(year, month),
    queryFn: () =>
      apiRequest<MonthlySummaryComparison>('/dashboard/monthly', { query: { year, month } }),
  });
}

export function useCategorySpending(year?: number, month?: number) {
  return useQuery({
    queryKey: queryKeys.dashboard.categorySpending(year, month),
    queryFn: () =>
      apiRequest<CategorySpendingRow[]>('/dashboard/category-spending', { query: { year, month } }),
  });
}

export function useNetWorth(date?: string) {
  return useQuery({
    queryKey: queryKeys.dashboard.netWorth(date),
    queryFn: () => apiRequest<NetWorthBreakdown>('/dashboard/net-worth', { query: { date } }),
  });
}

export function useNetWorthTrend(months = 6) {
  return useQuery({
    queryKey: queryKeys.dashboard.netWorthTrend(months),
    queryFn: () =>
      apiRequest<NetWorthTrendPoint[]>('/dashboard/net-worth/trend', { query: { months } }),
  });
}

export function useIncomeExpenseTrend(months = 6) {
  return useQuery({
    queryKey: queryKeys.dashboard.incomeExpenseTrend(months),
    queryFn: () =>
      apiRequest<IncomeExpenseTrendPoint[]>('/dashboard/income-expense-trend', {
        query: { months },
      }),
  });
}

export function useDebtTrend(months = 6) {
  return useQuery({
    queryKey: queryKeys.dashboard.debtTrend(months),
    queryFn: () => apiRequest<DebtTrendPoint[]>('/dashboard/debt', { query: { months } }),
  });
}

export function useCreditUtilization() {
  return useQuery({
    queryKey: queryKeys.dashboard.creditUtilization,
    queryFn: () => apiRequest<CreditUtilizationRow[]>('/dashboard/credit-utilization'),
  });
}
