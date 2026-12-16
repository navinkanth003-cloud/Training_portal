import React from 'react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export function formatWhen(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace('T', ' ').slice(0, 16);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function SummaryTiles({ tiles }: { tiles: { label: string; value: number; unit: string; emphasis?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className={cn(
            'rounded-xl border px-4 py-3',
            tile.emphasis ? 'border-primary/30 bg-secondary' : 'border-border bg-card',
          )}
        >
          <p className="text-xs font-semibold text-muted-foreground">{tile.label}</p>
          <p className="mt-1 text-[28px] font-bold leading-none tabular-nums text-foreground">{String(tile.value).padStart(2, '0')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{tile.unit}</p>
        </div>
      ))}
    </div>
  );
}

export function QueueBadge({ children, tone }: { children: React.ReactNode; tone: 'attention' | 'done' | 'neutral' }) {
  const toneClass = tone === 'attention'
    ? 'border-brown-border bg-brown-soft text-brown'
    : tone === 'done'
      ? 'border-primary/20 bg-secondary text-primary'
      : 'border-border bg-muted text-muted-foreground';
  return <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', toneClass)}>{children}</span>;
}

export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  if (max <= 0) return null;
  const pct = Math.round((value / max) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="font-semibold tabular-nums text-foreground">{value} / {max} · {pct}%</span>
      </div>
      <Progress
        value={pct}
        aria-label={`${label}, ${value} of ${max}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      />
    </div>
  );
}

export function QueueHeading({ title }: { title: string }) {
  return <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">{title}</h2>;
}

export function EmptyQueue({ title }: { title: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-4 py-5">
      <p className="text-sm font-semibold">{title}</p>
    </div>
  );
}
