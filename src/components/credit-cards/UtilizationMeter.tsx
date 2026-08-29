import { cn } from '@/lib/utils';

/**
 * A restrained horizontal utilization bar — informational, not decorative.
 * Color shifts only at meaningful thresholds (consistent with "financial
 * tool, not a casino": no gradients, no gamified badges).
 */
export function UtilizationMeter({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const barColor = percent >= 100 ? 'bg-destructive' : percent >= 75 ? 'bg-warning' : 'bg-primary';

  return (
    <div className="space-y-1">
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-[width]', barColor)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
