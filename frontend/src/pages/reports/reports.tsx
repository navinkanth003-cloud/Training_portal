import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Banner } from '@/components/shared/banner';
import { Download } from 'lucide-react';
import { apiGet, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';

interface AttendanceReport {
  totalStudents: number;
  totalSessionsConducted: number;
  overallAttendanceRate: number;
  batchSummaries: { batchName: string; studentCount: number; sessionsConducted: number; attendanceRate: number }[];
}
interface Programme { id: string; name: string; }
interface Progress { programmeName: string; plannedSessions: number; completedSessions: number; completionPercentage: number; totalStudentsEnrolled: number; activeBatches: number; }

function download(name: string, lines: string[]) {
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export const ReportsPage: React.FC = () => {
  const [attendance, setAttendance] = useState<AttendanceReport | null>(null);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [defaulters, setDefaulters] = useState<{ registerNumber: string; fullName: string; batchName: string; attendancePercentage: number }[]>([]);
  const [assignments, setAssignments] = useState<{ assignments: number; waitingForEvaluation: number; evaluated: number; drafts: number } | null>(null);
  const [comparison, setComparison] = useState<{ preAveragePercent?: number | null; postAveragePercent?: number | null; preAttempts: number; postAttempts: number } | null>(null);
  const [performance, setPerformance] = useState<{ batches: { batchName: string; students: number; attendanceRate: number; submissionRate: number; sessionsCompleted: number; sessionsPlanned: number }[]; trainers: { trainerName: string; sessions: number; completedSessions: number }[] } | null>(null);
  const [followUps, setFollowUps] = useState<{ registerNumber: string; fullName: string; batchName: string; department?: string; attendancePercentage: number; reasons: string[] }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const run = async () => {
      try {
        const [report, programmes, low, assignmentReport, comparisonReport, performanceReport, followUpRows] = await Promise.all([
          apiGet<AttendanceReport>('/reports/attendance'),
          apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
          apiGet<typeof defaulters>('/reports/defaulters'),
          apiGet<NonNullable<typeof assignments>>('/reports/assignments'),
          apiGet<NonNullable<typeof comparison>>('/reports/comparison'),
          apiGet<NonNullable<typeof performance>>('/reports/performance'),
          apiGet<typeof followUps>('/reports/follow-up'),
        ]);
        setAttendance(report);
        setDefaulters(low ?? []);
        setFollowUps(followUpRows ?? []);
        setAssignments(assignmentReport);
        setComparison(comparisonReport);
        setPerformance(performanceReport);
        const rows = await Promise.all(rowsOf(programmes).map((programme) => apiGet<Progress>(`/reports/programmes/${programme.id}/progress`).catch(() => null)));
        setProgress(rows.filter((row): row is Progress => Boolean(row)));
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    run();
  }, []);

  const exportAttendance = () => {
    setBusy('attendance');
    const lines = ['Batch,Students,Sessions,Attendance %', ...(attendance?.batchSummaries ?? []).map((batch) => `${batch.batchName},${batch.studentCount},${batch.sessionsConducted},${batch.attendanceRate}`)];
    download('attendance-report.csv', lines);
    setBusy('');
  };

  const exportProgress = () => {
    setBusy('progress');
    const lines = ['Programme,Planned,Completed,Completion %,Students,Batches', ...progress.map((row) => `${row.programmeName},${row.plannedSessions},${row.completedSessions},${row.completionPercentage},${row.totalStudentsEnrolled},${row.activeBatches}`)];
    download('programme-progress.csv', lines);
    setBusy('');
  };

  return (
    <div className="space-y-6">
      <style>{'@media print { body * { visibility: hidden; } #follow-up, #follow-up * { visibility: visible; } #follow-up { position: absolute; left: 0; top: 0; width: 100%; background: white; } #follow-up .no-print { visibility: hidden; } }'}</style>
      <PageHeader title="Reports" description="Attendance, follow-up, assignment progress, and programme completion for the batches you can access." />
      <Banner error={error} />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Attendance register</CardTitle>
            <CardDescription>
              {attendance ? `${attendance.totalStudents} students, ${attendance.totalSessionsConducted} sessions, ${Number(attendance.overallAttendanceRate).toFixed(1)}% overall.` : 'Loading attendance.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(attendance?.batchSummaries ?? []).map((batch) => (
              <p key={batch.batchName} className="text-sm">{batch.batchName}: {Number(batch.attendanceRate).toFixed(1)}% across {batch.sessionsConducted} sessions</p>
            ))}
            <Button size="sm" variant="outline" onClick={exportAttendance} disabled={busy === 'attendance'}><Download className="mr-2 h-4 w-4" /> Export attendance</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Programme progress</CardTitle>
            <CardDescription>Completed sessions against the planned timetable.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {progress.length === 0 && <p className="text-sm text-muted-foreground">No programme progress yet.</p>}
            {progress.map((row) => (
              <p key={row.programmeName} className="text-sm">{row.programmeName}: {row.completedSessions}/{row.plannedSessions} sessions ({Number(row.completionPercentage).toFixed(1)}%)</p>
            ))}
            <Button size="sm" variant="outline" onClick={exportProgress} disabled={busy === 'progress'}><Download className="mr-2 h-4 w-4" /> Export progress</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Attendance defaulters</CardTitle>
            <CardDescription>Students under the attendance threshold after at least one marked session. Trainers see only their batches.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {defaulters.length === 0 && <p className="text-sm text-muted-foreground">Nobody is below the threshold.</p>}
            {defaulters.map((row) => <p key={row.registerNumber} className="text-sm">{row.registerNumber} • {row.fullName} • {row.batchName} • {row.attendancePercentage}%</p>)}
            <Button size="sm" variant="outline" onClick={() => download('attendance-defaulters.csv', ['Register,Name,Batch,Attendance %', ...defaulters.map((row) => `${row.registerNumber},${row.fullName},${row.batchName},${row.attendancePercentage}`)])}><Download className="mr-2 h-4 w-4" /> Export defaulters</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Assignments</CardTitle>
            <CardDescription>{assignments ? `${assignments.assignments} published, ${assignments.waitingForEvaluation} waiting, ${assignments.evaluated} scored, ${assignments.drafts} drafts.` : 'Loading assignment counts.'}</CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pre-training and post-training</CardTitle>
            <CardDescription>
              {comparison
                ? `Pre ${comparison.preAveragePercent ?? '—'}% from ${comparison.preAttempts} attempts. Post ${comparison.postAveragePercent ?? '—'}% from ${comparison.postAttempts} attempts.`
                : 'Loading comparison.'}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card id="follow-up">
          <CardHeader>
            <CardTitle>Students who need follow-up</CardTitle>
            <CardDescription>Attendance below the threshold, or a published assignment that is past due and still unsubmitted.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {followUps.length === 0 && <p className="text-sm text-muted-foreground">Nobody currently matches those rules.</p>}
            {followUps.map((row) => (
              <div key={`${row.batchName}-${row.registerNumber}`}>
                <p className="text-sm font-medium">{row.registerNumber} • {row.fullName} • {row.batchName}{row.department ? ` • ${row.department}` : ''}</p>
                {row.reasons.map((reason) => <p key={reason} className="text-sm text-muted-foreground">{reason}</p>)}
              </div>
            ))}
            <div className="flex gap-2 no-print">
              <Button size="sm" variant="outline" onClick={() => window.print()}>Print this list</Button>
              <Button size="sm" variant="outline" onClick={() => download('follow-up.csv', ['Register,Name,Batch,Department,Attendance,Reasons', ...followUps.map((row) => `${row.registerNumber},${row.fullName},${row.batchName},${row.department || ''},${row.attendancePercentage},"${row.reasons.join('; ')}"`)])}><Download className="mr-2 h-4 w-4" /> Export follow-up</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="no-print">
          <CardHeader><CardTitle>Batch delivery</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(performance?.batches ?? []).map((batch) => (
              <p key={batch.batchName} className="text-sm">{batch.batchName}: {batch.attendanceRate}% attendance, {batch.submissionRate}% submitted, {batch.sessionsCompleted}/{batch.sessionsPlanned} sessions</p>
            ))}
            {(performance?.trainers ?? []).map((trainer) => (
              <p key={trainer.trainerName} className="text-sm">{trainer.trainerName}: {trainer.completedSessions} of {trainer.sessions} sessions completed</p>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
