import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Download } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { StudentAttendance } from './student-attendance';

interface BatchSummary { batchId: string; batchName: string; studentCount: number; sessionsConducted: number; attendanceRate: number; }
interface Report { totalStudents: number; totalSessionsConducted: number; overallAttendanceRate: number; batchSummaries: BatchSummary[]; }
interface Correction { id: string; studentName: string; registerNumber: string; oldStatus: string; newStatus: string; reason: string; status: string; }
interface AttendanceRow { id: string; studentName: string; registerNumber: string; status: string; }

export const AttendanceReportPage: React.FC = () => {
  const { hasRole } = useAuth();
  if (hasRole('STUDENT')) return <StudentAttendance />;
  return <StaffAttendanceReport />;
};

const StaffAttendanceReport: React.FC = () => {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const [report, setReport] = useState<Report | null>(null);
  const [pending, setPending] = useState<Correction[]>([]);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [sessions, setSessions] = useState<{ id: string; label: string }[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [attendanceId, setAttendanceId] = useState('');
  const [newStatus, setNewStatus] = useState('PRESENT');
  const [reason, setReason] = useState('');
  const [decisionNote, setDecisionNote] = useState('Reviewed against the session register.');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const [nextReport, nextSessions] = await Promise.all([
        apiGet<Report>('/reports/attendance'),
        apiGet<{ id: string; sessionDate: string; batchName: string; moduleTitle?: string }[]>('/timetable'),
      ]);
      setReport(nextReport);
      const options = (nextSessions ?? []).map((session) => ({ id: session.id, label: `${session.sessionDate} • ${session.batchName} • ${session.moduleTitle || 'Session'}` }));
      setSessions(options);
      if (!sessionId && options[0]) setSessionId(options[0].id);
      if (isAdmin) {
        const corrections = await apiGet<Correction[]>('/attendance/corrections/pending');
        setPending(corrections ?? []);
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const viewSession = async (id: string) => {
    setSessionId(id);
    try {
      const result = await apiGet<AttendanceRow[]>(`/attendance/sessions/${id}`);
      setRows(result ?? []);
      setAttendanceId(result?.[0]?.id ?? '');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const exportCsv = () => {
    const lines = ['Batch,Students,Sessions,Attendance %'];
    (report?.batchSummaries ?? []).forEach((batch) => lines.push(`${batch.batchName},${batch.studentCount},${batch.sessionsConducted},${batch.attendanceRate}`));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'attendance-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const requestCorrection = async () => {
    try {
      await apiSend('post', '/attendance/corrections', { attendanceId, newStatus, reason });
      setNotice('Correction request sent to the admin.');
      setReason('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const review = async (id: string, approve: boolean) => {
    try {
      await apiSend('put', `/attendance/corrections/${id}/review?approve=${approve}&decisionNote=${encodeURIComponent(decisionNote)}`);
      setNotice(approve ? 'Correction approved.' : 'Correction rejected.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description={report ? `${report.totalStudents} students • ${report.totalSessionsConducted} sessions • ${Number(report.overallAttendanceRate).toFixed(1)}% overall` : 'Loading the attendance register.'}>
        <Button variant="outline" size="sm" onClick={exportCsv}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
        <Link to="/attendance/mark"><Button size="sm">Mark a session</Button></Link>
      </PageHeader>
      <Banner error={error} notice={notice} />
      <Card>
        <CardHeader><CardTitle>By batch</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Batch</TableHead><TableHead>Students</TableHead><TableHead>Sessions</TableHead><TableHead>Attendance</TableHead></TableRow></TableHeader>
            <TableBody>
              {(report?.batchSummaries ?? []).length === 0 && <TableRow><TableCell colSpan={4}>No attendance has been saved yet.</TableCell></TableRow>}
              {(report?.batchSummaries ?? []).map((batch) => (
                <TableRow key={batch.batchId}>
                  <TableCell>{batch.batchName}</TableCell>
                  <TableCell>{batch.studentCount}</TableCell>
                  <TableCell>{batch.sessionsConducted}</TableCell>
                  <TableCell>{Number(batch.attendanceRate).toFixed(1)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Session register</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Select value={sessionId} onValueChange={viewSession}>
              <SelectTrigger className="w-full sm:w-[420px]"><SelectValue placeholder="Choose a session" /></SelectTrigger>
              <SelectContent>{sessions.map((session) => <SelectItem key={session.id} value={session.id}>{session.label}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" onClick={() => sessionId && viewSession(sessionId)}>Load register</Button>
          </div>
          {rows.map((row) => <p key={row.id} className="text-sm">{row.registerNumber} • {row.studentName} • {row.status}</p>)}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Label>Record to correct</Label>
              {rows.length === 0 && <p className="mt-1 text-sm text-muted-foreground">Load a session first. The students in that register appear here.</p>}
              {rows.length > 0 && (
                <div className="mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
                  {rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      className={`block w-full rounded px-2 py-1.5 text-left text-sm ${attendanceId === row.id ? 'bg-accent text-primary' : 'hover:bg-accent'}`}
                      onClick={() => setAttendanceId(row.id)}
                    >
                      {row.registerNumber} • {row.studentName} ({row.status})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <Label>New status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRESENT">PRESENT</SelectItem>
                  <SelectItem value="ABSENT">ABSENT</SelectItem>
                  <SelectItem value="LATE">LATE</SelectItem>
                  <SelectItem value="EXCUSED">EXCUSED</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Reason</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
          <Button onClick={requestCorrection} disabled={!attendanceId || !reason}>Request correction</Button>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader><CardTitle>Pending corrections</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Label>Decision note</Label>
            <Input value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} />
            {pending.length === 0 && <p className="text-sm text-muted-foreground">No correction is waiting.</p>}
            {pending.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-sm">
                <span>{item.registerNumber} • {item.studentName}: {item.oldStatus} → {item.newStatus}. {item.reason}</span>
                <span className="space-x-2">
                  <Button size="sm" onClick={() => review(item.id, true)}>Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => review(item.id, false)}>Reject</Button>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
