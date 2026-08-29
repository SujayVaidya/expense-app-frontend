import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatTileProps {
  label: string;
  value: string;
  tone?: 'default' | 'positive' | 'destructive';
  hint?: ReactNode;
}

/** A single headline number — the right form when the data's job is "one figure," not a plot. */
export function StatTile({ label, value, tone = 'default', hint }: StatTileProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            'text-2xl font-semibold tabular-nums',
            tone === 'positive' && 'text-positive',
            tone === 'destructive' && 'text-destructive',
          )}
        >
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
