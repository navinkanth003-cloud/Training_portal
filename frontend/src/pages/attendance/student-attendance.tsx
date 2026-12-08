import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Banner } from '@/components/shared/banner';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';

interface Summary { attendancePercentage: number; attendedSessions: number; totalSessions: number; }
interface Breakdown { present: number; late: number; absent: number; excused: number; }
interface Row { id: string; sessionDate: string; moduleTitle?: string; batchName?: string; status: string; }
interface Correction { id: string; oldStatus: string; newStatus: string; reason: string; status: string; decisionNote?: string; }
interface Mine { summary: Summary; breakdown: Breakdown; records: Row[]; corrections: Correction[]; }

export const StudentAttendance: React.FC = () => {
  const [mine, setMine] = useState<Mine | null>(null);
  const [attendanceId, setAttendanceId] = useState('');
  const [newStatus, setNewStatus] = useState('PRESENT');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiGet<Mine>('/attendance/me');
      setMine(data);
      setAttendanceId(data.records[0]?.id || '');
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const request = async () => {
    setNotice('');
    try {
      await apiSend('post', '/attendance/corrections', { attendanceId, newStatus, reason });
      setNotice('Correction request sent. An admin reviews it before the official mark changes.');
      setReason('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My attendance"
        description={mine ? `${mine.summary.attendancePercentage}% • Present ${mine.breakdown.present}, Late ${mine.breakdown.late}, Absent ${mine.breakdown.absent}, Excused ${mine.breakdown.excused}. Present and Late count. Excused sessions stay out of the percentage.` : 'Your official attendance. You can ask for a correction. You cannot change the official mark yourself.'}
      />
      <Banner error={error} notice={notice} />
      {loading && <p className="text-sm text-muted-foreground">Loading attendance…</p>}
      {!loading && (mine?.records.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No attendance has been marked for you yet.</p>}
      {(mine?.records.length ?? 0) > 0 && (
        <Card>
          <CardHeader><CardTitle>Session register</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mine?.records.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.sessionDate}</TableCell>
                    <TableCell>{row.moduleTitle || 'Session'}</TableCell>
                    <TableCell>{row.batchName}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      {(mine?.records.length ?? 0) > 0 && (
        <Card>
          <CardHeader><CardTitle>Ask for a correction</CardTitle></CardHeader>
          <CardContent className="grid gap-3 max-w-lg">
            <Label>Session</Label>
            <Select value={attendanceId} onValueChange={setAttendanceId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {mine?.records.map((row) => (
                  <SelectItem key={row.id} value={row.id}>{row.sessionDate} • {row.status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Label>Status you believe is correct</Label>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PRESENT">PRESENT</SelectItem>
                <SelectItem value="LATE">LATE</SelectItem>
                <SelectItem value="ABSENT">ABSENT</SelectItem>
                <SelectItem value="EXCUSED">EXCUSED</SelectItem>
              </SelectContent>
            </Select>
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(event) => setReason(event.target.value)} />
            <Button disabled={!attendanceId || reason.trim().length < 5} onClick={request}>Send request</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>Correction requests</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(mine?.corrections.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">You have not asked for a correction.</p>}
          {mine?.corrections.map((item) => (
            <p key={item.id} className="text-sm">{item.oldStatus} → {item.newStatus}: {item.status}{item.decisionNote ? ` • ${item.decisionNote}` : ''}. {item.reason}</p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
