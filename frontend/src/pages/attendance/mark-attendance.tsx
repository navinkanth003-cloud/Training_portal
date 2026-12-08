import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Banner } from '@/components/shared/banner';
import { cn } from '@/lib/utils';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';
import { SessionRow } from '@/hooks/use-overview';
import { useAuth } from '@/hooks/use-auth';
import { Navigate } from 'react-router-dom';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const;

interface Enrolment { studentId: string; registerNumber: string; fullName: string; department?: string; }
interface RecordRow { studentId: string; registerNumber: string; name: string; department?: string; status: string; }

export const MarkAttendancePage: React.FC = () => {
  const { hasRole } = useAuth();
  const [params] = useSearchParams();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionId, setSessionId] = useState(params.get('sessionId') || '');
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiGet<SessionRow[]>('/timetable').then((rows) => {
      setSessions(rows ?? []);
      if (!sessionId && rows?.[0]) setSessionId(rows[0].id);
    }).catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const session = sessions.find((item) => item.id === sessionId);
    if (!session) return;
    Promise.all([
      apiGet<Enrolment[]>(`/batches/${session.batchId}/students`),
      apiGet<{ studentId: string; status: string }[]>(`/attendance/sessions/${sessionId}`).catch(() => []),
    ]).then(([students, marked]) => {
      const byStudent = new Map((marked ?? []).map((row) => [row.studentId, row.status]));
      setRecords((students ?? []).map((student) => ({
        studentId: student.studentId,
        registerNumber: student.registerNumber,
        name: student.fullName,
        department: student.department,
        status: byStudent.get(student.studentId) || 'PRESENT',
      })));
      setError('');
    }).catch((err) => setError(getErrorMessage(err)));
  }, [sessionId, sessions]);

  const save = async () => {
    setSaving(true);
    setNotice('');
    try {
      await apiSend('post', '/attendance/sessions', {
        sessionId,
        records: records.map((row) => ({ studentId: row.studentId, status: row.status })),
      });
      setNotice('Attendance saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (hasRole('STUDENT')) return <Navigate to="/attendance" replace />;

  return (
    <div className="space-y-6">
      <PageHeader title="Mark attendance" description="Choose a session, set each learner, then save.">
        <Button variant="outline" size="sm" onClick={() => setRecords((rows) => rows.map((row) => ({ ...row, status: 'PRESENT' })))}>Mark all present</Button>
        <Button size="sm" onClick={save} disabled={!sessionId || records.length === 0 || saving}>{saving ? 'Saving...' : 'Save attendance'}</Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>Only learners enrolled in the session batch are listed.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={sessionId} onValueChange={setSessionId}>
            <SelectTrigger className="w-full sm:w-[420px]"><SelectValue placeholder="Choose a session" /></SelectTrigger>
            <SelectContent>
              {sessions.map((session) => (
                <SelectItem key={session.id} value={session.id}>{session.sessionDate} • {session.batchName} • {session.moduleTitle || 'Session'}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Register</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 && <TableRow><TableCell colSpan={4}>No enrolled students for this session.</TableCell></TableRow>}
              {records.map((row) => (
                <TableRow key={row.studentId}>
                  <TableCell className="font-mono text-xs">{row.registerNumber}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.department}</TableCell>
                  <TableCell className="space-x-1">
                    {STATUSES.map((status) => (
                      <Button key={status} size="sm" variant={row.status === status ? 'default' : 'outline'} className={cn('h-7 text-xs')} onClick={() => setRecords((current) => current.map((item) => item.studentId === row.studentId ? { ...item, status } : item))}>
                        {status}
                      </Button>
                    ))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
