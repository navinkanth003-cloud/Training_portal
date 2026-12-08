import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { apiGet, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Badge { code: string; title: string; detail: string; earnedAt?: string; }
interface EventRow { points: number; reason: string; earnedAt?: string; }
interface Mine { points: number; badges: Badge[]; recent: EventRow[]; }
interface BoardRow { registerNumber: string; name: string; batchName: string; points: number; badges: number; }
interface Batch { id: string; batchName: string; }

const RULES = [
  '10 points for an assignment submitted on time, 4 if it is late. A second submission does not add points.',
  '2 points for Present and 1 point for Late. Each session counts once.',
  '8 points for submitting an assessment, and 5 points for named session feedback. Anonymous feedback is not scored.',
  'Badges: First step, On time, Steady attendance after three Present marks, Feedback given, Test taken, and Building momentum at 30 points.',
];

export const RecognitionPage: React.FC = () => {
  const { hasRole } = useAuth();
  const student = hasRole('STUDENT');
  const staff = hasRole('VENDOR_ADMIN') || hasRole('COLLEGE_ADMIN');
  const [mine, setMine] = useState<Mine | null>(null);
  const [board, setBoard] = useState<BoardRow[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchId, setBatchId] = useState('ALL');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (student) {
          setMine(await apiGet<Mine>('/recognition/me'));
        } else {
          if (staff) {
            const page = await apiGet<SpringPage<Batch>>('/batches', { page: 0, size: 50 });
            setBatches(rowsOf(page));
          }
          const params = staff && batchId !== 'ALL' ? { batchId } : undefined;
          setBoard(await apiGet<BoardRow[]>('/recognition/board', params));
        }
        setError('');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [student, staff, batchId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recognition"
        description="Points come from attendance, submitted work, assessments, and named feedback. They are not a grade."
      />
      <Banner error={error} />
      {loading && <p className="text-sm text-muted-foreground">Loading recognition…</p>}

      {student && mine && (
        <>
          <Card>
            <CardHeader><CardTitle>{mine.points} points</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {mine.badges.length === 0 && <p className="text-sm text-muted-foreground">No badge yet. A submitted assignment, a present mark, a test, or named feedback will start one.</p>}
              {mine.badges.map((badge) => (
                <div key={badge.code} className="rounded border p-3">
                  <p className="font-medium">{badge.title}</p>
                  <p className="text-sm text-muted-foreground">{badge.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent points</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {mine.recent.length === 0 && <p className="text-sm text-muted-foreground">Nothing has been recorded yet.</p>}
              {mine.recent.map((event) => (
                <p key={`${event.earnedAt}-${event.reason}`} className="text-sm">+{event.points} • {event.reason}</p>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {!student && (
        <Card>
          <CardHeader>
            <CardTitle>Batch board</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {staff && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Label htmlFor="recognition-batch">Batch</Label>
              <Select value={batchId} onValueChange={setBatchId}>
                <SelectTrigger id="recognition-batch" className="w-full sm:w-56"><SelectValue placeholder="All batches" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All batches</SelectItem>
                  {batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}
                </SelectContent>
              </Select>
              </div>
            )}
            {!loading && board.length === 0 && <p className="text-sm text-muted-foreground">No enrolled students on the batches you can see.</p>}
            {board.map((row, index) => (
              <p key={`${row.batchName}-${row.registerNumber}`} className="text-sm">
                {index + 1}. {row.name} • {row.registerNumber} • {row.batchName} • {row.points} points • {row.badges} badges
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>How points are earned</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {RULES.map((rule) => <p key={rule} className="text-sm text-muted-foreground">{rule}</p>)}
        </CardContent>
      </Card>
    </div>
  );
};
