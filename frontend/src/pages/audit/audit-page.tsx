import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Banner } from '@/components/shared/banner';
import { apiGet, getErrorMessage } from '@/lib/api';

interface Entry { id: string; actor: string; action: string; entityType?: string; detail?: string; createdAt?: string; }

export const AuditPage: React.FC = () => {
  const [rows, setRows] = useState<Entry[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<Entry[]>('/audit').then(setRows).catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" />
      <Banner error={error} />
      <div className="space-y-3">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No audited actions yet.</p>}
        {rows.map((row) => {
          let detail = row.detail || '';
          try { detail = JSON.parse(detail).detail || detail; } catch { /* keep the stored text */ }
          return (
            <Card key={row.id}>
              <CardContent className="space-y-1 p-4 text-sm">
                <p className="text-xs text-muted-foreground">{row.createdAt?.replace('T', ' ').slice(0, 16)}</p>
                <p className="break-words font-medium">{row.action}</p>
                <p className="break-words text-muted-foreground">{row.actor}</p>
                {detail && <p className="whitespace-pre-wrap break-words">{detail}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
