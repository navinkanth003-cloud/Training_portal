import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Download } from 'lucide-react';
import { apiGet, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface AttendanceReport {
  totalStudents: number;
  totalSessionsConducted: number;
  overallAttendanceRate: number;
  attendanceThreshold?: number;
  attendanceRule?: string;
  batchSummaries: { batchId?: string; batchName: string; studentCount: number; sessionsConducted: number; attendanceRate: number }[];
}
interface Programme { id: string; name: string; }
interface Progress { programmeName: string; plannedSessions: number; completedSessions: number; completionPercentage: number; totalStudentsEnrolled: number; activeBatches: number; planConfigured?: boolean; }
interface Defaulter { registerNumber: string; fullName: string; batchName: string; attendancePercentage: number; attendedSessions: number; totalSessions: number; attendanceRecorded?: boolean; }
interface AssignmentLine { id: string; title: string; batchName: string; dueAt?: string; publishedAt?: string; received: number; awaitingSubmission: number; waitingReview: number; scored: number; submissionRate: number; }
interface AssignmentReport { assignments: number; waitingForEvaluation: number; evaluated: number; drafts: number; lines?: AssignmentLine[]; }
interface Comparison { preAveragePercent?: number | null; postAveragePercent?: number | null; preAttempts: number; postAttempts: number; pairedStudents?: number; pairedGap?: number | null; }
interface Performance { batches: { batchName: string; students: number; attendanceRate: number; submissionRate: number; sessionsCompleted: number; sessionsPlanned: number }[]; trainers: { trainerName: string; sessions: number; completedSessions: number }[]; }
interface FollowUp { registerNumber: string; fullName: string; batchName: string; department?: string; attendancePercentage: number; reasons: string[]; }
interface AssessmentLine { id: string; title: string; assessmentType: string; publishedAt?: string; started: number; inExam: number; awaitingGrade: number; graded: number; notStarted: number; averagePercent?: number | null; passRate?: number | null; }
interface AssessmentResult { attemptId: string; studentName: string; registerNumber: string; status: string; score?: number | null; maxMarks?: number | null; passed?: boolean | null; submittedAt?: string | null; }
interface Batch { id: string; batchName: string; }
interface StudentHours { studentId: string; registerNumber: string; fullName: string; batchName: string; classHours: number; assessmentHours: number; totalHours: number; sessionsAttended: number; }
interface HoursReport { totalHours: number; studentCount: number; lines: StudentHours[]; rule?: string; }
type Tab = 'overview' | 'attendance' | 'assignments' | 'assessments' | 'progress' | 'hours';

function formatHours(value: number) {
  const totalMinutes = Math.max(0, Math.round(Number(value) * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

function cell(value: string | number | null | undefined) {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function download(name: string, rows: (string | number | null | undefined)[][]) {
  const blob = new Blob([rows.map((row) => row.map(cell).join(',')).join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function localIso(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function stamp() {
  return localIso(new Date());
}

export const ReportsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const staff = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER']);
  const [tab, setTab] = useState<Tab>('overview');
  const [period, setPeriod] = useState('ALL');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [batchId, setBatchId] = useState('ALL');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [attendance, setAttendance] = useState<AttendanceReport | null>(null);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [defaulters, setDefaulters] = useState<Defaulter[]>([]);
  const [assignments, setAssignments] = useState<AssignmentReport | null>(null);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [performance, setPerformance] = useState<Performance | null>(null);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [assessments, setAssessments] = useState<AssessmentLine[]>([]);
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [hours, setHours] = useState<HoursReport | null>(null);
  const [openAssessment, setOpenAssessment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const dates = (() => {
    const today = new Date();
    if (period === 'MONTH') return { from: localIso(new Date(today.getFullYear(), today.getMonth(), 1)), to: localIso(today) };
    if (period === 'DAYS30') {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      return { from: localIso(start), to: localIso(today) };
    }
    if (period === 'CUSTOM') return { from: customFrom, to: customTo };
    return { from: '', to: '' };
  })();

  const params = {
    ...(dates.from ? { from: dates.from } : {}),
    ...(dates.to ? { to: dates.to } : {}),
    ...(batchId !== 'ALL' ? { batchId } : {}),
  };
  const scopeName = `${batchId === 'ALL' ? 'all-batches' : (batches.find((batch) => batch.id === batchId)?.batchName || 'batch').replace(/\s+/g, '-')}_${dates.from || 'all'}_${dates.to || stamp()}`;

  useEffect(() => {
    apiGet<SpringPage<Batch>>('/batches', { page: 0, size: 100 }).then((page) => setBatches(rowsOf(page))).catch(() => setBatches([]));
  }, []);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const failures: string[] = [];
        const take = async <T,>(name: string, request: Promise<T>): Promise<T | null> => {
          try {
            return await request;
          } catch (err) {
            failures.push(`${name}: ${getErrorMessage(err)}`);
            return null;
          }
        };
        const [report, programmes, low, assignmentReport, comparisonReport, performanceReport, followUpRows, assessmentReport, hoursReport] = await Promise.all([
          take('Attendance', apiGet<AttendanceReport>('/reports/attendance', params)),
          take('Programmes', apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 })),
          take('Defaulters', apiGet<Defaulter[]>('/reports/defaulters', params)),
          take('Assignments', apiGet<AssignmentReport>('/reports/assignments', params)),
          take('Progress comparison', apiGet<Comparison>('/reports/comparison', params)),
          take('Batch performance', apiGet<Performance>('/reports/performance', params)),
          take('Follow-up', apiGet<FollowUp[]>('/reports/follow-up', params)),
          take('Assessments', apiGet<{ lines: AssessmentLine[] }>('/reports/assessments', params)),
          staff ? take('Student hours', apiGet<HoursReport>('/reports/hours', params)) : Promise.resolve(null),
        ]);
        setAttendance(report);
        setDefaulters(low ?? []);
        setFollowUps(followUpRows ?? []);
        setAssignments(assignmentReport);
        setComparison(comparisonReport);
        setPerformance(performanceReport);
        setAssessments(assessmentReport?.lines ?? []);
        setHours(hoursReport);
        const rows = await Promise.all(rowsOf(programmes).map((programme) => apiGet<Progress>(`/reports/programmes/${programme.id}/progress`, params).catch(() => null)));
        setProgress(rows.filter((row): row is Progress => Boolean(row)));
        setError(failures[0] || '');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [period, customFrom, customTo, batchId, staff]);

  const openResults = async (id: string) => {
    setOpenAssessment(id);
    try {
      setResults(await apiGet<AssessmentResult[]>(`/reports/assessments/${id}/results`, params));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const recorded = defaulters.filter((row) => row.attendanceRecorded !== false);
  const unmarked = defaulters.filter((row) => row.attendanceRecorded === false);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'assignments', label: 'Assignments' },
    { id: 'assessments', label: 'Assessments' },
    { id: 'progress', label: 'Progress' },
    ...(staff ? [{ id: 'hours' as const, label: 'Student hours' }] : []),
  ];

  return (
    <div className="space-y-6">
      <style>{'@media print { body * { visibility: hidden; } #follow-up, #follow-up * { visibility: visible; } #follow-up { position: absolute; left: 0; top: 0; width: 100%; background: white; } #follow-up .no-print { visibility: hidden; } }'}</style>
      <PageHeader title="Reports" />
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="h-11 lg:w-48" aria-label="Report period"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All time</SelectItem>
            <SelectItem value="MONTH">This month</SelectItem>
            <SelectItem value="DAYS30">Last 30 days</SelectItem>
            <SelectItem value="CUSTOM">Custom range</SelectItem>
          </SelectContent>
        </Select>
        {period === 'CUSTOM' && (
          <>
            <Input className="h-11 lg:w-40" type="date" aria-label="From" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
            <Input className="h-11 lg:w-40" type="date" aria-label="To" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
          </>
        )}
        <Select value={batchId} onValueChange={setBatchId}>
          <SelectTrigger className="h-11 lg:w-56" aria-label="Batch"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All my batches</SelectItem>
            {batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{batchId === 'ALL' ? 'All batches in your access' : batches.find((batch) => batch.id === batchId)?.batchName}</span>
        <span>{dates.from ? `${dates.from} to ${dates.to || 'today'}` : 'All time'}</span>
        {attendance?.attendanceRule && <span className="max-w-xl">{attendance.attendanceRule}</span>}
      </div>
      <Banner error={error} />
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button key={item.id} size="sm" variant={tab === item.id ? 'default' : 'outline'} onClick={() => setTab(item.id)}>{item.label}</Button>
        ))}
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading reports.</p>}

      {!loading && tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>At a glance</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Attendance', attendance ? `${Number(attendance.overallAttendanceRate).toFixed(1)}%` : '—'],
                ['Sessions conducted', String(attendance?.totalSessionsConducted ?? 0)],
                ['Assignments awaiting review', String(assignments?.waitingForEvaluation ?? 0)],
                ['Assessments awaiting a grade', String(assessments.reduce((sum, row) => sum + row.awaitingGrade, 0))],
                ['Students needing follow-up', String(followUps.length)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Pre-training and post-training</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Paired students', String(comparison?.pairedStudents || 0)],
                  ['Pre average', comparison?.preAveragePercent == null ? '—' : `${comparison.preAveragePercent}%`],
                  ['Post average', comparison?.postAveragePercent == null ? '—' : `${comparison.postAveragePercent}%`],
                  ['Gap', comparison?.pairedGap == null ? '—' : String(comparison.pairedGap)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground">{comparison?.pairedStudents ? `Pre comes from ${comparison.preAttempts} attempts. Post comes from ${comparison.postAttempts} attempts. The gap counts only students who completed both.` : 'The gap is shown only for students who completed both.'}</p>
              <Button size="sm" variant="outline" onClick={() => download(`pre-post_${scopeName}.csv`, [['Paired students', 'Pre %', 'Pre attempts', 'Post %', 'Post attempts', 'Gap'], [comparison?.pairedStudents || 0, comparison?.preAveragePercent ?? '', comparison?.preAttempts || 0, comparison?.postAveragePercent ?? '', comparison?.postAttempts || 0, comparison?.pairedGap ?? '']])}><Download className="mr-2 h-4 w-4" /> Export comparison</Button>
            </CardContent>
          </Card>
          <Card id="follow-up" className="md:col-span-2">
            <CardHeader><CardTitle>Students who need follow-up</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {followUps.length === 0 && <p className="text-sm text-muted-foreground">Nobody currently matches those rules.</p>}
              {followUps.map((row) => (
                <div key={`${row.batchName}-${row.registerNumber}`} className="rounded-md border p-3">
                  <p className="break-words text-sm font-medium">{row.fullName}</p>
                  <p className="break-words text-xs text-muted-foreground">{row.registerNumber}</p>
                  <p className="break-words text-xs text-muted-foreground">{row.batchName}{row.department ? ` · ${row.department}` : ''}</p>
                  <ul className="mt-2 space-y-1">
                    {row.reasons.map((reason) => <li key={reason} className="break-words text-sm">{reason}</li>)}
                  </ul>
                </div>
              ))}
              <div className="flex gap-2 no-print">
                <Button size="sm" variant="outline" onClick={() => window.print()}>Print this list</Button>
                <Button size="sm" variant="outline" onClick={() => download(`follow-up_${scopeName}.csv`, [['Register', 'Name', 'Batch', 'Department', 'Attendance', 'Reasons'], ...followUps.map((row) => [row.registerNumber, row.fullName, row.batchName, row.department || '', row.attendancePercentage, row.reasons.join('; ')])])}><Download className="mr-2 h-4 w-4" /> Export follow-up</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'attendance' && (
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Attendance register</CardTitle>
              <CardDescription>{attendance ? `${attendance.totalStudents} students, ${attendance.totalSessionsConducted} sessions, ${Number(attendance.overallAttendanceRate).toFixed(1)}% overall.` : ''}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(attendance?.batchSummaries ?? []).map((batch) => (
                <p key={batch.batchName} className="text-sm tabular-nums">{batch.batchName}: {Number(batch.attendanceRate).toFixed(1)}% across {batch.sessionsConducted} sessions, {batch.studentCount} students</p>
              ))}
              <Button size="sm" variant="outline" onClick={() => download(`attendance_${scopeName}.csv`, [['Batch', 'Students', 'Sessions', 'Attendance %'], ...(attendance?.batchSummaries ?? []).map((batch) => [batch.batchName, batch.studentCount, batch.sessionsConducted, batch.attendanceRate])])}><Download className="mr-2 h-4 w-4" /> Export attendance</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Below {attendance?.attendanceThreshold ?? 'the'}%</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {recorded.length === 0 && <p className="text-sm text-muted-foreground">Nobody with marked attendance is below the threshold.</p>}
              {recorded.map((row) => (
                <div key={row.registerNumber} className="rounded-md border p-3 text-sm">
                  <p className="break-words font-medium">{row.fullName}</p>
                  <p className="break-words text-xs text-muted-foreground">{row.registerNumber} · {row.batchName}</p>
                  <p className="mt-1 tabular-nums">{row.attendancePercentage}% · {row.attendedSessions} attended of {row.totalSessions} marked</p>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => download(`defaulters_${scopeName}.csv`, [['Register', 'Name', 'Batch', 'Attendance %', 'Attended', 'Marked'], ...recorded.map((row) => [row.registerNumber, row.fullName, row.batchName, row.attendancePercentage, row.attendedSessions, row.totalSessions])])}><Download className="mr-2 h-4 w-4" /> Export defaulters</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>No attendance recorded</CardTitle><CardDescription>Shown for all time. A chosen period lists only students who have marks in that period.</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              {unmarked.length === 0 && <p className="text-sm text-muted-foreground">Every listed student has at least one marked session, or a period is selected.</p>}
              {unmarked.map((row) => (
                <div key={row.registerNumber} className="rounded-md border p-3 text-sm">
                  <p className="break-words font-medium">{row.fullName}</p>
                  <p className="break-words text-xs text-muted-foreground">{row.registerNumber} · {row.batchName}</p>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => download(`no-attendance_${scopeName}.csv`, [['Register', 'Name', 'Batch'], ...unmarked.map((row) => [row.registerNumber, row.fullName, row.batchName])])}><Download className="mr-2 h-4 w-4" /> Export unmarked</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'assignments' && (
        <Card>
          <CardHeader>
            <CardTitle>Assignments</CardTitle>
            <CardDescription>{assignments ? `${assignments.assignments} in this scope, ${assignments.waitingForEvaluation} waiting, ${assignments.evaluated} scored, ${assignments.drafts} drafts.` : ''}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Assignment</th>
                    <th className="py-2 pr-3 font-medium">Batch</th>
                    <th className="py-2 pr-3 font-medium">Due</th>
                    <th className="py-2 pr-3 font-medium">Received</th>
                    <th className="py-2 pr-3 font-medium">Not submitted</th>
                    <th className="py-2 pr-3 font-medium">Waiting</th>
                    <th className="py-2 pr-3 font-medium">Scored</th>
                    <th className="py-2 font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {(assignments?.lines ?? []).map((row) => (
                    <tr key={row.id} className="border-b">
                      <td className="max-w-[16rem] whitespace-normal break-words py-2 pr-3"><Link className="font-medium text-primary" to="/assignments">{row.title}</Link></td>
                      <td className="py-2 pr-3">{row.batchName}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.dueAt ? row.dueAt.slice(0, 10) : '—'}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.received}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.awaitingSubmission}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.waitingReview}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.scored}</td>
                      <td className="py-2 tabular-nums">{row.submissionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(assignments?.lines ?? []).length === 0 && <p className="text-sm text-muted-foreground">No assignments in this scope.</p>}
            <Button size="sm" variant="outline" onClick={() => download(`assignments_${scopeName}.csv`, [['Assignment', 'Batch', 'Due', 'Received', 'Not submitted', 'Waiting', 'Scored', 'Submission %'], ...(assignments?.lines ?? []).map((row) => [row.title, row.batchName, row.dueAt || '', row.received, row.awaitingSubmission, row.waitingReview, row.scored, row.submissionRate])])}><Download className="mr-2 h-4 w-4" /> Export assignments</Button>
          </CardContent>
        </Card>
      )}

      {!loading && tab === 'assessments' && (
        <div className="grid gap-4">
          <Card>
            <CardHeader><CardTitle>Assessment summary</CardTitle><CardDescription>Pass rate appears only when the paper has a pass mark. Average uses graded scores.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Assessment</th>
                      <th className="py-2 pr-3 font-medium">Type</th>
                      <th className="py-2 pr-3 font-medium">Started</th>
                      <th className="py-2 pr-3 font-medium">Not started</th>
                      <th className="py-2 pr-3 font-medium">In exam</th>
                      <th className="py-2 pr-3 font-medium">Awaiting</th>
                      <th className="py-2 pr-3 font-medium">Graded</th>
                      <th className="py-2 pr-3 font-medium">Average</th>
                      <th className="py-2 font-medium">Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.map((row) => (
                      <tr key={row.id} className="border-b">
                        <td className="py-2 pr-3"><button type="button" className="font-medium text-primary" onClick={() => void openResults(row.id)}>{row.title}</button></td>
                        <td className="py-2 pr-3">{row.assessmentType}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.started}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.notStarted}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.inExam}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.awaitingGrade}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.graded}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.averagePercent == null ? '—' : `${row.averagePercent}%`}</td>
                        <td className="py-2 tabular-nums">{row.passRate == null ? '—' : `${row.passRate}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {assessments.length === 0 && <p className="text-sm text-muted-foreground">No published assessments in this scope.</p>}
              <Button size="sm" variant="outline" onClick={() => download(`assessments_${scopeName}.csv`, [['Assessment', 'Type', 'Started', 'Not started', 'In exam', 'Awaiting', 'Graded', 'Average %', 'Pass %'], ...assessments.map((row) => [row.title, row.assessmentType, row.started, row.notStarted, row.inExam, row.awaitingGrade, row.graded, row.averagePercent ?? '', row.passRate ?? ''])])}><Download className="mr-2 h-4 w-4" /> Export assessments</Button>
            </CardContent>
          </Card>
          {openAssessment && (
            <Card>
              <CardHeader><CardTitle>Results</CardTitle><CardDescription>{assessments.find((row) => row.id === openAssessment)?.title}</CardDescription></CardHeader>
              <CardContent className="space-y-2">
                {results.length === 0 && <p className="text-sm text-muted-foreground">No attempts in this scope.</p>}
                {results.map((row) => (
                  <div key={row.attemptId} className="rounded-md border p-3 text-sm">
                    <p className="break-words font-medium">{row.studentName}</p>
                    <p className="break-words text-xs text-muted-foreground">{row.registerNumber} · {row.status}</p>
                    <p className="mt-1 tabular-nums">{row.score == null ? 'No score' : `${row.score}${row.maxMarks != null ? ` / ${row.maxMarks}` : ''}`}{row.passed == null ? '' : row.passed ? ' · Passed' : ' · Not passed'}{row.submittedAt ? ` · ${row.submittedAt.slice(0, 16).replace('T', ' ')}` : ''}</p>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => download(`assessment-results_${scopeName}.csv`, [['Register', 'Student', 'Status', 'Score', 'Max', 'Passed', 'Submitted'], ...results.map((row) => [row.registerNumber, row.studentName, row.status, row.score ?? '', row.maxMarks ?? '', row.passed == null ? '' : row.passed ? 'Passed' : 'Not passed', row.submittedAt || ''])])}><Download className="mr-2 h-4 w-4" /> Export results</Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!loading && staff && tab === 'hours' && (
        <Card>
          <CardHeader>
            <CardTitle>Student hours</CardTitle>
            <CardDescription>{hours?.rule || 'Class time and assessment time for each student.'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Students</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{hours?.studentCount ?? 0}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Total hours</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatHours(hours?.totalHours ?? 0)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Average</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatHours((hours?.studentCount ?? 0) > 0 ? (hours?.totalHours ?? 0) / (hours?.studentCount ?? 1) : 0)}</p>
              </div>
            </div>
            {(hours?.lines ?? []).length === 0 && <p className="text-sm text-muted-foreground">No student hours in this period.</p>}
            {(hours?.lines ?? []).length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Student</th>
                      <th className="py-2 pr-3 font-medium">Register</th>
                      <th className="py-2 pr-3 font-medium">Batch</th>
                      <th className="py-2 pr-3 font-medium">Sessions</th>
                      <th className="py-2 pr-3 font-medium">Class</th>
                      <th className="py-2 pr-3 font-medium">Assessments</th>
                      <th className="py-2 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(hours?.lines ?? []).map((row) => (
                      <tr key={row.studentId} className="border-b">
                        <td className="max-w-[14rem] whitespace-normal break-words py-2 pr-3 font-medium">{row.fullName}</td>
                        <td className="whitespace-normal break-words py-2 pr-3">{row.registerNumber}</td>
                        <td className="max-w-[12rem] whitespace-normal break-words py-2 pr-3">{row.batchName}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.sessionsAttended}</td>
                        <td className="py-2 pr-3 tabular-nums">{formatHours(row.classHours)}</td>
                        <td className="py-2 pr-3 tabular-nums">{formatHours(row.assessmentHours)}</td>
                        <td className="py-2 font-medium tabular-nums">{formatHours(row.totalHours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Button size="sm" variant="outline" onClick={() => download(`student-hours_${scopeName}.csv`, [['Register', 'Student', 'Batch', 'Sessions attended', 'Class hours', 'Assessment hours', 'Total hours'], ...(hours?.lines ?? []).map((row) => [row.registerNumber, row.fullName, row.batchName, row.sessionsAttended, row.classHours, row.assessmentHours, row.totalHours])])}><Download className="mr-2 h-4 w-4" /> Export hours</Button>
          </CardContent>
        </Card>
      )}

      {!loading && tab === 'progress' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Programme progress</CardTitle><CardDescription>Planned days come from the curriculum. Completed sessions follow the selected period.</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              {progress.length === 0 && <p className="text-sm text-muted-foreground">No programme progress yet.</p>}
              {progress.map((row) => (
                <p key={row.programmeName} className="text-sm tabular-nums">{row.programmeName}: {row.planConfigured === false ? 'Not configured' : `${row.completedSessions}/${row.plannedSessions} sessions (${Number(row.completionPercentage).toFixed(1)}%)`} · {row.totalStudentsEnrolled} students · {row.activeBatches} batches</p>
              ))}
              <Button size="sm" variant="outline" onClick={() => download(`programme-progress_${scopeName}.csv`, [['Programme', 'Planned', 'Completed', 'Completion %', 'Students', 'Batches', 'Configured'], ...progress.map((row) => [row.programmeName, row.planConfigured === false ? '' : row.plannedSessions, row.completedSessions, row.planConfigured === false ? 'Not configured' : row.completionPercentage, row.totalStudentsEnrolled, row.activeBatches, row.planConfigured === false ? 'No' : 'Yes'])])}><Download className="mr-2 h-4 w-4" /> Export progress</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Batch delivery</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(performance?.batches ?? []).map((batch) => (
                <p key={batch.batchName} className="text-sm tabular-nums">{batch.batchName}: {batch.attendanceRate}% attendance, {batch.submissionRate}% submitted, {batch.sessionsCompleted}/{batch.sessionsPlanned} sessions</p>
              ))}
              {(performance?.trainers ?? []).map((trainer) => (
                <p key={trainer.trainerName} className="text-sm">{trainer.trainerName}: {trainer.completedSessions} of {trainer.sessions} sessions completed</p>
              ))}
              <Button size="sm" variant="outline" onClick={() => download(`batch-delivery_${scopeName}.csv`, [['Batch', 'Students', 'Attendance %', 'Submission %', 'Completed', 'Planned'], ...(performance?.batches ?? []).map((batch) => [batch.batchName, batch.students, batch.attendanceRate, batch.submissionRate, batch.sessionsCompleted, batch.sessionsPlanned])])}><Download className="mr-2 h-4 w-4" /> Export delivery</Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
