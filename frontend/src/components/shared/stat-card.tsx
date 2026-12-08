import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon: Icon,
  trend,
  className,
}) => {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
          <div className="rounded-lg bg-accent p-2.5 text-primary">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-4">
          <h3 className="text-[26px] font-semibold tabular-nums tracking-tight text-foreground">{value}</h3>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
          {trend && (
            <p className="mt-2 flex items-center text-xs">
              <span
                className={cn(
                  'font-medium',
                  trend.isPositive ? 'text-success' : 'text-destructive'
                )}
              >
                {trend.isPositive ? '+' : ''}
                {trend.value}%
              </span>
              <span className="text-muted-foreground ml-1">vs last week</span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
