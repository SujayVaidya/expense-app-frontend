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
import type { DebtTrendPoint } from '@/types/api';

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short' });

/** Debt composition over time — stacked bar, two fixed categorical slots (credit card, loan). */
export function DebtTrendChart({ data }: { data: DebtTrendPoint[] }) {
  const rows = data.map((point) => ({
    label: MONTH_LABEL.format(new Date(Date.UTC(point.year, point.month - 1, 1))),
    creditCard: minorToMajorRupees(point.creditCardOutstanding),
    loan: minorToMajorRupees(point.loanPrincipal),
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ left: 8, right: 8 }}>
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
        <Bar
          dataKey="creditCard"
          name="Credit cards"
          stackId="debt"
          fill="var(--chart-series-1)"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="loan"
          name="Loans"
          stackId="debt"
          fill="var(--chart-series-2)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
