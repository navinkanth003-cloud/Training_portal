import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Banner } from '@/components/shared/banner';
import { LoadingState } from '@/components/shared/loading-state';
import { Progress } from '@/components/ui/progress';
import { apiGet, getErrorMessage, rowsOf, SpringPage, totalOf } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { SessionRow } from '@/hooks/use-overview';
import { clock, formatDay, localIsoDate, percent, settled } from './format';
import { WorkList, WorkRow } from './dashboard-parts';

interface Programme { id: string; name: string; status: string; startDate?: string; endDate?: string; totalHours?: number; collegeName?: string; }
interface BatchProgress { batchName: string; students: number; attendanceRate: number; sessionsCompleted: number; sessionsPlanned: number; }
interface Defaulter { registerNumber: string; fullName: string; batchName: string; attendancePercentage: number; }
interface Ticket { id: string; subject: string; status: string; }

export const CollegeDashboard: React.FC = () => {
  const { user } = useAuth();
  const today = localIsoDate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [students, setStudents] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState<number | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [batches, setBatches] = useState<BatchProgress[]>([]);
  const [defaulters, setDefaulters] = useState<Defaulter[]>([]);
  const [corrections, setCorrections] = useState(0);
  const [waiting, setWaiting] = useState(0);
  const [openTickets, setOpenTickets] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const collegeId = user?.collegeId;
        const [college, programmes, studentPage, attendance, timetable, performance, low, pending, assignments, tickets] = await Promise.allSettled([
          collegeId ? apiGet<{ name: string }>(`/colleges/${collegeId}`) : Promise.resolve(null),
          collegeId
            ? apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 10, collegeId })
            : Promise.resolve({ content: [], totalElements: 0, totalPages: 0, number: 0 }),
          apiGet<SpringPage<unknown>>('/students', { page: 0, size: 1 }),
          apiGet<{ overallAttendanceRate?: number }>('/reports/attendance'),
          apiGet<SessionRow[]>('/timetable'),
          apiGet<{ batches: BatchProgress[] }>('/reports/performance'),
          apiGet<Defaulter[]>('/reports/defaulters'),
          apiGet<unknown[]>('/attendance/corrections/pending'),
          apiGet<{ waitingForEvaluation: number }>('/reports/assignments'),
          apiGet<Ticket[]>('/support'),
        ]);
        const collegeValue = settled(college, null);
        setCollegeName(collegeValue?.name || '');
        const programmeRows = rowsOf(settled(programmes, null));
        setProgramme(programmeRows.find((item) => item.status === 'ACTIVE') || programmeRows[0] || null);
        setStudents(totalOf(settled(studentPage, null)));
        const rate = settled(attendance, null)?.overallAttendanceRate;
        setAttendanceRate(rate == null ? null : Number(rate));
        setSessions(settled(timetable, []));
        setBatches(settled(performance, { batches: [] }).batches ?? []);
        setDefaulters(settled(low, []));
        setCorrections(settled(pending, []).length);
        setWaiting(settled(assignments, null)?.waitingForEvaluation ?? 0);
        setOpenTickets(settled(tickets, []).filter((ticket) => ticket.status === 'OPEN').length);
        setError(attendance.status === 'rejected' ? getErrorMessage(attendance.reason) : '');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.collegeId]);

  const upcoming = sessions
    .filter((session) => session.sessionDate >= today && session.status !== 'CANCELLED' && session.status !== 'COMPLETED')
    .sort((a, b) => `${a.sessionDate}${a.startTime}`.localeCompare(`${b.sessionDate}${b.startTime}`))
    .slice(0, 5);
  const todayCount = sessions.filter((session) => session.sessionDate === today && session.status !== 'CANCELLED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={collegeName || 'College operations'}
        description={programme
          ? `${programme.name}${programme.startDate ? ` · ${formatDay(programme.startDate)}` : ''}${programme.endDate ? ` to ${formatDay(programme.endDate)}` : ''}`
          : 'Training activity for this college.'}
      >
        <Button asChild size="sm" variant="outline"><Link to="/students/import">Import students</Link></Button>
        <Button asChild size="sm"><Link to="/timetable">Schedule a session</Link></Button>
      </PageHeader>
      <Banner error={error} />
      {loading && <LoadingState />}

      {!loading && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Summary label="Enrolled students" value={String(students)} />
            <Summary label="Batches" value={String(batches.length)} />
            <Summary label="Attendance" value={percent(attendanceRate)} />
            <Summary label="Sessions today" value={String(todayCount)} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Needs attention</CardTitle>
              <CardDescription>Low attendance, unscored work, corrections, and open support for this college’s records.</CardDescription>
            </CardHeader>
            <CardContent>
              <WorkList empty="Nothing in the college queue needs a decision right now.">
                {defaulters.slice(0, 4).map((student) => (
                  <WorkRow
                    key={student.registerNumber}
                    href="/reports"
                    title={`${student.fullName} · ${student.batchName}`}
                    detail={`${percent(student.attendancePercentage)} attendance`}
                    tone="warning"
                  />
                ))}
                {waiting > 0 && <WorkRow href="/assignments" title={`${waiting} submission${waiting === 1 ? '' : 's'} waiting for a score`} detail="Trainers still need to evaluate this work" tone="warning" />}
                {corrections > 0 && <WorkRow href="/attendance" title={`${corrections} attendance correction${corrections === 1 ? '' : 's'} pending`} detail="These wait for a vendor decision" tone="warning" />}
                {openTickets > 0 && <WorkRow href="/support" title={`${openTickets} open support request${openTickets === 1 ? '' : 's'}`} detail="Read and reply from Support" />}
              </WorkList>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Batches</CardTitle>
                <CardDescription>Attendance and sessions completed against the timetable.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {batches.length === 0 && <p className="text-sm text-muted-foreground">No batch is recorded for this college yet.</p>}
                {batches.map((batch) => {
                  const ratio = batch.sessionsPlanned ? Math.min(100, (batch.sessionsCompleted / batch.sessionsPlanned) * 100) : 0;
                  return (
                    <div key={batch.batchName} className="space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-medium">{batch.batchName}</p>
                        <p className="text-xs text-muted-foreground">{batch.students} students · {percent(batch.attendanceRate)} · {batch.sessionsCompleted}/{batch.sessionsPlanned} sessions</p>
                      </div>
                      <Progress value={ratio} />
                    </div>
                  );
                })}
                <Button asChild size="sm" variant="outline"><Link to="/batches">Open batches</Link></Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <div>
                  <CardTitle>Upcoming timetable</CardTitle>
                  <CardDescription>Next sessions that are still to be delivered.</CardDescription>
                </div>
                <Button asChild size="sm" variant="outline"><Link to="/timetable">Open timetable</Link></Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcoming.length === 0 && <p className="text-sm text-muted-foreground">No upcoming session is on the timetable.</p>}
                {upcoming.map((session) => (
                  <div key={session.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-medium">{session.moduleTitle || session.batchName}</p>
                      <p className="text-xs text-muted-foreground">{session.batchName} · {formatDay(session.sessionDate)} · {clock(session.startTime)}–{clock(session.endTime)} · {session.roomName || 'Room not set'}</p>
                    </div>
                    <StatusBadge status={session.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm"><Link to="/students">Student directory</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/batches/allocate">Allocate a student</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/support">Announce to a batch</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/reports">Reports</Link></Button>
          </div>
        </>
      )}
    </div>
  );
};

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
