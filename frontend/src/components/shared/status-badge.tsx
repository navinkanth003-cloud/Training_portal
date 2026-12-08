import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const normalized = status.toUpperCase();

  let variantClass = 'bg-muted text-muted-foreground border-border';

  if (['ACTIVE', 'COMPLETED', 'PRESENT', 'APPROVED', 'PUBLISHED', 'EVALUATED', 'SUBMITTED'].includes(normalized)) {
    variantClass = 'bg-secondary text-primary border-primary/20';
  } else if (['IN_PROGRESS', 'PENDING', 'SCHEDULED', 'LATE', 'DRAFT', 'NOT_STARTED'].includes(normalized)) {
    variantClass = 'bg-brown-soft text-brown border-brown-border';
  } else if (['ABSENT', 'CANCELLED', 'REJECTED', 'INACTIVE', 'AUTO_SUBMITTED'].includes(normalized)) {
    variantClass = 'bg-brown-soft text-brown-hover border-brown-border';
  } else if (['EXCUSED'].includes(normalized)) {
    variantClass = 'bg-card text-muted-foreground border-border';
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
