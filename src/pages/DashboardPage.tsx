import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { StatTile } from '@/components/dashboard/StatTile';
import { IncomeExpenseChart } from '@/components/dashboard/IncomeExpenseChart';
import { ExpenseCategoryChart } from '@/components/dashboard/ExpenseCategoryChart';
import { NetWorthTrendChart } from '@/components/dashboard/NetWorthTrendChart';
import { DebtTrendChart } from '@/components/dashboard/DebtTrendChart';
import { CreditUtilizationList } from '@/components/dashboard/CreditUtilizationList';
import {
  useCategorySpending,
  useCreditUtilization,
  useDashboardSummary,
  useDebtTrend,
  useIncomeExpenseTrend,
  useMonthlySummary,
  useNetWorthTrend,
} from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/money';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function buildRecentMonthOptions(count = 12) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
  });
}

export default function DashboardPage() {
  const monthOptions = buildRecentMonthOptions();
  const [selected, setSelected] = useState(monthOptions[0]);

  const {
    data: summary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    error: summaryError,
    refetch: refetchSummary,
  } = useDashboardSummary();
  const { data: monthly } = useMonthlySummary(selected?.year, selected?.month);
  const { data: categorySpending } = useCategorySpending(selected?.year, selected?.month);
  const { data: incomeExpenseTrend } = useIncomeExpenseTrend(6);
  const { data: netWorthTrend } = useNetWorthTrend(6);
  const { data: debtTrend } = useDebtTrend(6);
  const { data: creditUtilization } = useCreditUtilization();

  if (isSummaryLoading) return <LoadingState rows={4} />;
  if (isSummaryError || !summary)
    return <ErrorState error={summaryError} onRetry={() => refetchSummary()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your financial position at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Net Worth" value={formatMoney(summary.netWorth.netWorth)} />
        <StatTile
          label="Cash"
          value={formatMoney(
            String(
              BigInt(summary.netWorth.assetsByType.BANK ?? '0') +
                BigInt(summary.netWorth.assetsByType.CASH ?? '0'),
            ),
          )}
        />
        <StatTile
          label="Investments"
          value={formatMoney(summary.netWorth.assetsByType.INVESTMENT ?? '0')}
        />
        <StatTile
          label="Total Debt"
          value={formatMoney(summary.netWorth.totalLiabilities)}
          tone="destructive"
        />
        <StatTile
          label="Credit Card Outstanding"
          value={formatMoney(summary.creditCardOutstanding)}
        />
        <StatTile
          label="Monthly Income"
          value={formatMoney(summary.monthlyIncome)}
          tone="positive"
        />
        <StatTile label="Monthly Expenses" value={formatMoney(summary.monthlyExpenses)} />
        <StatTile
          label="Monthly Savings"
          value={formatMoney(summary.monthlySavings)}
          tone="positive"
        />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Monthly summary</h2>
        <Select
          value={selected ? `${selected.year}-${selected.month}` : undefined}
          onValueChange={(v) => {
            const [year, month] = v.split('-').map(Number);
            setSelected({ year: year!, month: month! });
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map((option) => (
              <SelectItem
                key={`${option.year}-${option.month}`}
                value={`${option.year}-${option.month}`}
              >
                {MONTH_NAMES[option.month - 1]} {option.year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {monthly && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Income" value={formatMoney(monthly.current.income)} />
          <StatTile label="Expenses" value={formatMoney(monthly.current.netExpenses)} />
          <StatTile label="Savings" value={formatMoney(monthly.current.savings)} tone="positive" />
          <StatTile
            label="Savings rate"
            value={`${monthly.current.savingsRatePercent.toFixed(0)}%`}
            hint={`${monthly.previous.savingsRatePercent.toFixed(0)}% last month`}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {incomeExpenseTrend && <IncomeExpenseChart data={incomeExpenseTrend} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Expense breakdown by category</CardTitle>
          </CardHeader>
          <CardContent>
            {categorySpending && categorySpending.length > 0 ? (
              <ExpenseCategoryChart data={categorySpending} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No expenses this month.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Net worth trend</CardTitle>
          </CardHeader>
          <CardContent>{netWorthTrend && <NetWorthTrendChart data={netWorthTrend} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Debt trend</CardTitle>
          </CardHeader>
          <CardContent>{debtTrend && <DebtTrendChart data={debtTrend} />}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Credit card utilization</CardTitle>
        </CardHeader>
        <CardContent>
          {creditUtilization && <CreditUtilizationList data={creditUtilization} />}
        </CardContent>
      </Card>
    </div>
  );
}
