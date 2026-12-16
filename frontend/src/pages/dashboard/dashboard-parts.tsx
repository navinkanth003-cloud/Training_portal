import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function WorkList({ empty, children }: { empty: string; children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return <div className="space-y-2">{items}</div>;
}

export function WorkRow({
  href,
  title,
  detail,
  tone = 'muted',
}: {
  href: string;
  title: string;
  detail: string;
  tone?: 'muted' | 'warning' | 'danger';
}) {
  return (
    <Link to={href} className="block rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-accent/60">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {detail ? (
        <p className={cn('mt-0.5 text-xs', tone === 'warning' && 'text-warning', tone === 'danger' && 'text-destructive', tone === 'muted' && 'text-muted-foreground')}>
          {detail}
        </p>
      ) : null}
    </Link>
  );
}
