import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { minorToMajorRupees, tooltipFormatter } from './chartFormat';
import type { NetWorthTrendPoint } from '@/types/api';

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short' });

/** Net worth over time — a single-series trend, one hue, light fill under the line. */
export function NetWorthTrendChart({ data }: { data: NetWorthTrendPoint[] }) {
  const rows = data.map((point) => ({
    label: MONTH_LABEL.format(new Date(Date.UTC(point.year, point.month - 1, 1))),
    netWorth: minorToMajorRupees(point.netWorth),
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={rows} margin={{ left: 8, right: 8 }}>
        <defs>
          <linearGradient id="netWorthFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-series-1)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--chart-series-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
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
          width={64}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          tickFormatter={(value: number) => `₹${Math.round(value / 100000)}L`}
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
        <Area
          type="monotone"
          dataKey="netWorth"
          name="Net worth"
          stroke="var(--chart-series-1)"
          strokeWidth={2}
          fill="url(#netWorthFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
