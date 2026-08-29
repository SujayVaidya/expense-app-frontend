import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { minorToMajorRupees, tooltipFormatter } from './chartFormat';
import type { CategorySpendingRow } from '@/types/api';

/** Expense breakdown by category, ranked by magnitude — a single-series bar chart, so one hue (no legend needed). */
export function ExpenseCategoryChart({ data }: { data: CategorySpendingRow[] }) {
  const rows = data
    .map((row) => ({ label: row.categoryName, amount: minorToMajorRupees(row.amount) }))
    .filter((row) => row.amount > 0)
    .slice(0, 8);

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 36)}>
      <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          tickFormatter={(value: number) => `₹${Math.round(value / 1000)}k`}
        />
        <YAxis
          type="category"
          dataKey="label"
          tickLine={false}
          axisLine={false}
          width={110}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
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
        <Bar dataKey="amount" name="Spent" fill="var(--chart-series-1)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
