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
      <PageHeader title="Audit log" description="Recent account, import, attendance, and evaluation actions." />
      <Banner error={error} />
      <Card>
        <CardContent className="space-y-2 p-4">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No audited actions yet. Imports, evaluations, password changes, and attendance decisions appear here.</p>}
          {rows.map((row) => {
            let detail = row.detail || '';
            try { detail = JSON.parse(detail).detail || detail; } catch { /* keep the stored text */ }
            return <p key={row.id} className="text-sm">{row.createdAt?.replace('T', ' ').slice(0, 16)} • {row.actor} • {row.action}{detail ? ` • ${detail}` : ''}</p>;
          })}
        </CardContent>
      </Card>
    </div>
  );
};
