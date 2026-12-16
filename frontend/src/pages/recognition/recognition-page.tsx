import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiGet, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Badge { code: string; title: string; detail: string; earnedAt?: string; }
interface EventRow { points: number; reason: string; earnedAt?: string; }
interface Mine { points: number; badges: Badge[]; recent: EventRow[]; }
interface BoardRow { registerNumber: string; name: string; batchName: string; points: number; badges: number; }
interface Batch { id: string; batchName: string; }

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
      <PageHeader title="Recognition" />
      <Banner error={error} />
      {loading && <p className="text-sm text-muted-foreground">Loading recognition…</p>}

      {student && mine && (
        <>
          <Card>
            <CardHeader><CardTitle>{mine.points} points</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {mine.badges.length === 0 && <p className="text-sm text-muted-foreground">No badge yet.</p>}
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
                <div key={`${event.earnedAt}-${event.reason}`} className="rounded-md border p-3 text-sm">
                  <p className="font-medium tabular-nums">+{event.points}</p>
                  <p className="break-words text-muted-foreground">{event.reason}</p>
                </div>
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
            {!loading && board.length === 0 && <p className="text-sm text-muted-foreground">No students.</p>}
            {board.length > 0 && (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Register</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Points</TableHead>
                      <TableHead>Badges</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {board.map((row, index) => (
                      <TableRow key={`${row.batchName}-${row.registerNumber}`}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell className="max-w-[12rem] whitespace-normal break-words font-medium">{row.name}</TableCell>
                        <TableCell className="whitespace-normal break-words">{row.registerNumber}</TableCell>
                        <TableCell className="max-w-[12rem] whitespace-normal break-words">{row.batchName}</TableCell>
                        <TableCell className="tabular-nums">{row.points}</TableCell>
                        <TableCell className="tabular-nums">{row.badges}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

    </div>
  );
};
