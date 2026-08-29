import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { minorToMajorRupees, tooltipFormatter } from './chartFormat';
import type { IncomeExpenseTrendPoint } from '@/types/api';

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short' });

interface ChartRow {
  label: string;
  income: number;
  expenses: number;
}

/** Income vs. expenses per month — answers "am I spending more than I earn?" Two fixed categorical slots (never cycled). */
export function IncomeExpenseChart({ data }: { data: IncomeExpenseTrendPoint[] }) {
  const rows: ChartRow[] = data.map((point) => ({
    label: MONTH_LABEL.format(new Date(Date.UTC(point.year, point.month - 1, 1))),
    income: minorToMajorRupees(point.income),
    expenses: minorToMajorRupees(point.netExpenses),
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={rows} barGap={4} margin={{ left: 8, right: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          tickFormatter={(value: number) => `₹${Math.round(value / 1000)}k`}
        />
        <Tooltip
          formatter={tooltipFormatter}
          contentStyle={{
            background: 'var(--popover)',
            color: 'var(--popover-foreground)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: 'var(--muted-foreground)' }} />
        <Bar dataKey="income" name="Income" fill="var(--chart-series-1)" radius={[4, 4, 0, 0]} />
        <Bar
          dataKey="expenses"
          name="Expenses"
          fill="var(--chart-series-2)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
