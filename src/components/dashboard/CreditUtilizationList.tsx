import { AlertTriangleIcon, CheckCircle2Icon } from 'lucide-react';
import { formatMoney } from '@/lib/money';
import type { CreditUtilizationRow } from '@/types/api';

/**
 * Utilization crosses meaningful thresholds — that's STATE, not series
 * identity, so it uses the reserved status palette (never a categorical
 * hue), always paired with an icon + label per the accessibility rule.
 */
function statusFor(percent: number, isOverLimit: boolean) {
  if (isOverLimit || percent >= 90) {
    return { color: 'var(--chart-status-critical)', label: 'Over limit', Icon: AlertTriangleIcon };
  }
  if (percent >= 50) {
    return {
      color: 'var(--chart-status-warning)',
      label: 'High utilization',
      Icon: AlertTriangleIcon,
    };
  }
  return { color: 'var(--chart-status-good)', label: 'Healthy', Icon: CheckCircle2Icon };
}

export function CreditUtilizationList({ data }: { data: CreditUtilizationRow[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">No credit cards yet.</p>;
  }

  return (
    <div className="space-y-4">
      {data.map((card) => {
        const status = statusFor(card.utilizationPercent, card.isOverLimit);
        const width = Math.max(0, Math.min(100, card.utilizationPercent));
        return (
          <div key={card.creditCardId} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{card.name}</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <status.Icon className="size-3.5" style={{ color: status.color }} />
                {status.label}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-[width]"
                style={{ width: `${width}%`, backgroundColor: status.color }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{formatMoney(card.outstanding)} outstanding</span>
              <span>
                {card.utilizationPercent.toFixed(0)}% of {formatMoney(card.creditLimit)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
