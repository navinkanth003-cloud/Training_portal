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
import { SessionRow } from '@/hooks/use-overview';
import { formatDay, formatWhen, localIsoDate, percent, settled, upcomingRoomClashes } from './format';
import { WorkList, WorkRow } from './dashboard-parts';

interface Programme { id: string; name: string; status: string; startDate?: string; endDate?: string; totalHours?: number; collegeName?: string; }
interface ProgressReport { programmeName: string; plannedSessions: number; completedSessions: number; completionPercentage: number; totalStudentsEnrolled: number; activeBatches: number; }
interface FollowUp { registerNumber: string; fullName: string; batchName: string; reasons: string[]; attendancePercentage: number; }
interface Ticket { id: string; subject: string; status: string; requester: string; }
interface AuditEntry { id: string; actor: string; action: string; detail?: string; createdAt?: string; }
interface Settings { attendanceThreshold: number; completionAttendance: number; completionSessionPercent: number; }

export const VendorDashboard: React.FC = () => {
  const today = localIsoDate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [progress, setProgress] = useState<ProgressReport[]>([]);
  const [colleges, setColleges] = useState(0);
  const [students, setStudents] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState<number | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [clashes, setClashes] = useState<{ room: string; date: string; batches: string }[]>([]);
  const [corrections, setCorrections] = useState(0);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const programmePage = await apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 8 });
        const programmeRows = rowsOf(programmePage);
        setProgrammes(programmeRows);
        const [collegePage, studentPage, attendance, assignments, follow, timetable, pending, support, entries, current, ...progressResults] = await Promise.allSettled([
          apiGet<SpringPage<unknown>>('/colleges', { page: 0, size: 1 }),
          apiGet<SpringPage<unknown>>('/students', { page: 0, size: 1 }),
          apiGet<{ overallAttendanceRate?: number }>('/reports/attendance'),
          apiGet<{ waitingForEvaluation: number }>('/reports/assignments'),
          apiGet<FollowUp[]>('/reports/follow-up'),
          apiGet<SessionRow[]>('/timetable'),
          apiGet<unknown[]>('/attendance/corrections/pending'),
          apiGet<Ticket[]>('/support'),
          apiGet<AuditEntry[]>('/audit'),
          apiGet<Settings>('/settings'),
          ...programmeRows.slice(0, 4).map((programme) => apiGet<ProgressReport>(`/reports/programmes/${programme.id}/progress`)),
        ]);
        setColleges(totalOf(settled(collegePage, null)));
        setStudents(totalOf(settled(studentPage, null)));
        const rate = settled(attendance, null)?.overallAttendanceRate;
        setAttendanceRate(rate == null ? null : Number(rate));
        setWaiting(settled(assignments, null)?.waitingForEvaluation ?? 0);
        setFollowUps(settled(follow, []));
        setClashes(upcomingRoomClashes(settled(timetable, []), today));
        setCorrections(settled(pending, []).length);
        setTickets(settled(support, []).filter((ticket) => ticket.status === 'OPEN').slice(0, 3));
        setAudit(settled(entries, []).slice(0, 4));
        setSettings(settled(current, null));
        setProgress(progressResults.map((result) => settled(result as PromiseSettledResult<ProgressReport>, null)).filter((row): row is ProgressReport => Boolean(row)));
        setError(attendance.status === 'rejected' ? getErrorMessage(attendance.reason) : '');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [today]);

  const lead = programmes.find((item) => item.status === 'ACTIVE') || programmes[0];
  const leadProgress = progress.find((item) => item.programmeName === lead?.name) || progress[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={lead?.name || 'Programme health'}
        description={lead
          ? `${lead.collegeName || 'Programme'} · ${lead.totalHours || 30} hours${lead.startDate ? ` · ${formatDay(lead.startDate)}` : ''}${lead.endDate ? ` to ${formatDay(lead.endDate)}` : ''}`
          : 'What needs intervention across the training programme.'}
      >
        {lead && <StatusBadge status={lead.status} />}
        <Button asChild size="sm"><Link to="/timetable">Schedule a session</Link></Button>
      </PageHeader>
      <Banner error={error} />
      {loading && <LoadingState />}

      {!loading && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Attention required</CardTitle>
              <CardDescription>
                Follow-up, unscored work, timetable clashes, and open requests.
                {settings ? ` Certificates use ${Number(settings.completionAttendance)}% attendance and ${Number(settings.completionSessionPercent)}% of sessions.` : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkList empty="Nothing needs intervention right now.">
                {followUps.slice(0, 4).map((student) => (
                  <WorkRow
                    key={student.registerNumber}
                    href="/reports"
                    title={`${student.fullName} · ${student.batchName}`}
                    detail={`${percent(student.attendancePercentage)} · ${(student.reasons ?? []).join(', ')}`}
                    tone="warning"
                  />
                ))}
                {waiting > 0 && <WorkRow href="/assignments" title={`${waiting} submission${waiting === 1 ? '' : 's'} still unscored`} detail="Trainers have not recorded marks" tone="warning" />}
                {corrections > 0 && <WorkRow href="/attendance" title={`${corrections} attendance correction${corrections === 1 ? '' : 's'} to decide`} detail="Approve or reject from Attendance" tone="warning" />}
                {clashes.map((clash) => (
                  <WorkRow key={`${clash.room}-${clash.date}-${clash.batches}`} href="/timetable" title={`${clash.room} overlaps on ${formatDay(clash.date)}`} detail={clash.batches} tone="danger" />
                ))}
                {tickets.map((ticket) => (
                  <WorkRow key={ticket.id} href="/support" title={ticket.subject} detail={`${ticket.requester} · open support`} />
                ))}
              </WorkList>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Programme health</CardTitle>
                <CardDescription>{colleges} college{colleges === 1 ? '' : 's'} · {students} enrolled students · {percent(attendanceRate)} attendance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {progress.length === 0 && <p className="text-sm text-muted-foreground">No programme progress has been calculated yet.</p>}
                {(leadProgress ? [leadProgress, ...progress.filter((item) => item !== leadProgress)] : progress).map((row) => (
                  <div key={row.programmeName} className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-medium">{row.programmeName}</p>
                      <p className="text-xs text-muted-foreground">{row.completedSessions}/{row.plannedSessions} sessions · {row.activeBatches} batches · {row.totalStudentsEnrolled} students</p>
                    </div>
                    <Progress value={Number(row.completionPercentage) || 0} />
                  </div>
                ))}
                <Button asChild size="sm" variant="outline"><Link to="/certificates">Check certificate eligibility</Link></Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Latest audited actions.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {audit.length === 0 && <p className="text-sm text-muted-foreground">No audited actions yet.</p>}
                {audit.map((entry) => (
                  <p key={entry.id} className="text-sm">
                    <span className="text-muted-foreground">{formatWhen(entry.createdAt)} · </span>
                    {entry.actor} · {entry.action}
                  </p>
                ))}
                <Button asChild size="sm" variant="outline"><Link to="/audit">Open the audit log</Link></Button>
              </CardContent>
            </Card>
          </div>

          {programmes.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {programmes.map((item) => (
                <span key={item.id} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs">
                  {item.name} <StatusBadge status={item.status} />
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm"><Link to="/students/import">Import students</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/batches">Create a batch</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/assignments">Publish an assignment</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/reports">Open reports</Link></Button>
          </div>
        </>
      )}
    </div>
  );
}
