import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const normalized = status.toUpperCase();

  let variantClass = 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';

  if (['ACTIVE', 'COMPLETED', 'PRESENT', 'APPROVED', 'PUBLISHED'].includes(normalized)) {
    variantClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200';
  } else if (['IN_PROGRESS', 'PENDING', 'SCHEDULED', 'LATE', 'DRAFT'].includes(normalized)) {
    variantClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200';
  } else if (['ABSENT', 'CANCELLED', 'REJECTED', 'INACTIVE'].includes(normalized)) {
    variantClass = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200';
  } else if (['EXCUSED', 'SUBMITTED', 'EVALUATED'].includes(normalized)) {
    variantClass = 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200';
  }

  return (
    <Badge
      variant="outline"
      className={cn('font-semibold text-xs px-2.5 py-0.5 rounded-full border', variantClass, className)}
    >
      {normalized.replace('_', ' ')}
    </Badge>
  );
};
