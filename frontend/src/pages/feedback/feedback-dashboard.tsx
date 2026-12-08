import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Star, MessageSquare } from 'lucide-react';
import { apiGet, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { StudentFeedback } from './student-feedback';

interface FeedbackRow {
  id: string;
  sessionId: string;
  studentName: string;
  rating: number;
  trainerRating?: number;
  courseRating?: number;
  comments?: string;
  createdAt?: string;
  sessionLabel?: string;
  trainerNames?: string;
}

function average(values: number[]) {
  if (values.length === 0) return '—';
  return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1);
}

export const FeedbackDashboardPage: React.FC = () => {
  const { hasRole } = useAuth();
  if (hasRole('STUDENT')) return <StudentFeedback />;
  return <StaffFeedbackDashboard />;
};

const StaffFeedbackDashboard: React.FC = () => {
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [sessionId, setSessionId] = useState('ALL');
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<FeedbackRow[]>('/feedback')
      .then((result) => setRows(result ?? []))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const visible = useMemo(() => sessionId === 'ALL' ? rows : rows.filter((row) => row.sessionId === sessionId), [rows, sessionId]);
  const sessions = Array.from(new Map(rows.map((row) => [row.sessionId, row.sessionLabel || row.sessionId.slice(0, 8)])).entries());

  return (
    <div className="space-y-6">
      <PageHeader title="Feedback" description="What students wrote about the classes you handle. A trainer sees feedback for their own batches." />
      <Banner error={error} />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Responses" value={visible.length} description="In the current filter" icon={MessageSquare} />
        <StatCard title="Session rating" value={average(visible.map((row) => row.rating))} description="Out of 5" icon={Star} />
        <StatCard title="Trainer rating" value={average(visible.map((row) => row.trainerRating).filter((value): value is number => value != null))} description="Out of 5" icon={Star} />
      </div>
      <Select value={sessionId} onValueChange={setSessionId}>
        <SelectTrigger className="w-80"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All sessions</SelectItem>
          {sessions.map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}
        </SelectContent>
      </Select>
      {visible.length === 0 && <p className="text-sm text-muted-foreground">No feedback has been submitted yet.</p>}
      <div className="space-y-3">
        {visible.map((row) => (
          <Card key={row.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{row.studentName} • trainer {row.trainerRating ?? row.rating}/5</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{row.comments || 'No written comment.'}</p>
              <p className="mt-1 text-xs text-muted-foreground">{row.sessionLabel || 'Class'}{row.trainerNames ? ` • ${row.trainerNames}` : ''}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
