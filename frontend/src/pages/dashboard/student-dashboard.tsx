import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Banner } from '@/components/shared/banner';
import { LoadingState } from '@/components/shared/loading-state';
import { Progress } from '@/components/ui/progress';
import { apiGet, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { clock, formatDay, formatWhen, localIsoDate, percent, settled } from './format';
import { WorkList, WorkRow } from './dashboard-parts';

interface Me {
  fullName: string;
  registerNumber: string;
  department?: string;
  batchName?: string;
  programmeName?: string;
  batchId?: string;
}
interface Summary { attendancePercentage: number; attendedSessions: number; totalSessions: number; }
interface Breakdown { present: number; late: number; absent: number; excused: number; }
interface SessionRow { id: string; sessionDate: string; startTime?: string; endTime?: string; moduleTitle?: string; roomName?: string; status: string; teachers?: { teacherName: string }[]; }
interface Mine { assignment: { id: string; title: string; dueAt?: string }; submission?: { status: string; marks?: number } | null; }
interface Template { id: string; title: string; maxMarks: number; status: string; }
interface Attempt { templateId: string; status: string; totalScore?: number | null; }
interface Skill { skill: string; score?: number; maxScore?: number; comments?: string; }
interface Comparison { preTitle?: string; preScore?: number; preMax?: number; postTitle?: string; postScore?: number; postMax?: number; preGradedBy?: string; postGradedBy?: string; }
interface FeedbackItem { id: string; rating: number; comments?: string; createdAt?: string; }
interface Badge { code: string; title: string; detail: string; }
interface Certificate { code: string; programmeName: string; issuedAt?: string; }
interface Programme { name: string; totalHours?: number; startDate?: string; endDate?: string; status: string; }

export const StudentDashboard: React.FC = () => {
  const today = localIsoDate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [me, setMe] = useState<Me | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [breakdown, setBreakdown] = useState<Breakdown | null>(null);
  const [nextSession, setNextSession] = useState<SessionRow | null>(null);
  const [completed, setCompleted] = useState(0);
  const [planned, setPlanned] = useState(0);
  const [hours, setHours] = useState<number | null>(null);
  const [openWork, setOpenWork] = useState<Mine[]>([]);
  const [tests, setTests] = useState<Template[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [points, setPoints] = useState<number | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const profile = await apiGet<Me>('/students/me');
        setMe(profile);
        const [attendance, sessions, assignments, templates, attempts, skillRows, scores, notes, recognition, certificateRows, programmes] = await Promise.allSettled([
          apiGet<{ summary: Summary; breakdown: Breakdown }>('/attendance/me'),
          apiGet<SessionRow[]>('/timetable', profile.batchId ? { batchId: profile.batchId } : undefined),
          apiGet<Mine[]>('/assignments/mine'),
          apiGet<SpringPage<Template>>('/assessments/templates', { page: 0, size: 20 }),
          apiGet<Attempt[]>('/assessments/attempts/mine'),
          apiGet<Skill[]>('/students/me/skills'),
          apiGet<Comparison>('/students/me/comparison'),
          apiGet<FeedbackItem[]>('/feedback/mine'),
          apiGet<{ points: number; badges: Badge[] }>('/recognition/me'),
          apiGet<Certificate[]>('/certificates/mine'),
          apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
        ]);
        const attendanceValue = settled(attendance, null);
        setSummary(attendanceValue?.summary ?? null);
        setBreakdown(attendanceValue?.breakdown ?? null);
        const list = settled(sessions, []);
        const upcoming = list
          .filter((item) => item.sessionDate >= today && item.status !== 'CANCELLED' && item.status !== 'COMPLETED')
          .sort((a, b) => `${a.sessionDate}${a.startTime || ''}`.localeCompare(`${b.sessionDate}${b.startTime || ''}`));
        setNextSession(upcoming[0] ?? null);
        setPlanned(list.filter((item) => item.status !== 'CANCELLED').length);
        setCompleted(list.filter((item) => item.status === 'COMPLETED').length);
        const programme = rowsOf(settled(programmes, null)).find((item) => item.name === profile.programmeName);
        setHours(programme?.totalHours ?? null);
        const work = settled(assignments, []).filter((item) => !item.submission || item.submission.status === 'DRAFT');
        setOpenWork(work);
        const doneIds = new Set(settled(attempts, []).filter((item) => item.status === 'SUBMITTED' || item.status === 'EVALUATED').map((item) => item.templateId));
        setTests(rowsOf(settled(templates, null)).filter((item) => item.status === 'PUBLISHED' && !doneIds.has(item.id)));
        setSkills(settled(skillRows, []));
        setComparison(settled(scores, null));
        setFeedback(settled(notes, []).slice(0, 2));
        const mine = settled(recognition, null);
        setPoints(mine?.points ?? null);
        setBadges(mine?.badges ?? []);
        setCertificates(settled(certificateRows, []));
        setError(attendance.status === 'rejected' ? getErrorMessage(attendance.reason) : '');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [today]);

  const ratio = planned ? Math.min(100, (completed / planned) * 100) : 0;
  const line = nextSession?.sessionDate === today
    ? 'Your next class is on today’s timetable.'
    : openWork.length
      ? 'You have work waiting to be handed in.'
      : 'Here is where your training stands.';

  return (
    <div className="space-y-6">
      <PageHeader
        title={me ? `Hello, ${me.fullName}` : 'Your learning'}
        description={me ? `${line} ${me.batchName || 'No batch yet'}${me.programmeName ? ` · ${me.programmeName}` : ''}` : 'Your next class, progress, and work to hand in.'}
      />
      <Banner error={error} />
      {loading && <LoadingState />}

      {!loading && (
        <>
          <Card className="border-primary/20 bg-accent/30">
            <CardHeader>
              <CardTitle>Next class</CardTitle>
              <CardDescription>{me?.batchName || 'Your batch'} · {me?.registerNumber}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              {!nextSession && <p className="text-sm text-muted-foreground">No upcoming class is on your timetable.</p>}
              {nextSession && (
                <div>
                  <p className="text-lg font-semibold">{nextSession.moduleTitle || 'Class'}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDay(nextSession.sessionDate)} · {clock(nextSession.startTime)}–{clock(nextSession.endTime)} · {nextSession.roomName || 'Room not set'}
                  </p>
                  <p className="text-sm text-muted-foreground">{(nextSession.teachers ?? []).map((teacher) => teacher.teacherName).join(', ') || 'Trainer not set'}</p>
                </div>
              )}
              <Button asChild className="w-full sm:w-auto"><Link to="/timetable">View schedule</Link></Button>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Programme progress</CardTitle>
                <CardDescription>
                  {planned ? `${completed} of ${planned} sessions completed` : 'No sessions are on the timetable yet.'}
                  {hours ? ` · ${hours}-hour programme` : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress value={ratio} />
                <Button asChild size="sm" variant="outline"><Link to="/curriculum">Open curriculum</Link></Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Attendance</CardTitle>
                <CardDescription>Present and late count. Excused sessions stay out of the percentage.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-2xl font-semibold">{summary ? percent(summary.attendancePercentage) : '—'}</p>
                <p className="text-sm text-muted-foreground">
                  {breakdown
                    ? `${breakdown.present} present, ${breakdown.late} late, ${breakdown.absent} absent, ${breakdown.excused} excused`
                    : 'No attendance has been marked yet.'}
                </p>
                <Button asChild size="sm" variant="outline"><Link to="/attendance">Attendance history</Link></Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>To do</CardTitle>
              <CardDescription>Assignments still open, and published assessments you have not finished.</CardDescription>
            </CardHeader>
            <CardContent>
              <WorkList empty="Nothing is waiting. Check back when a new assignment or assessment is published.">
                {openWork.map((item) => {
                  const due = item.assignment.dueAt ? new Date(item.assignment.dueAt) : null;
                  const overdue = Boolean(due && due.getTime() < Date.now());
                  const dueSoon = Boolean(due && !overdue && due.getTime() - Date.now() < 48 * 60 * 60 * 1000);
                  const label = !due ? 'No due date' : overdue ? `Overdue · ${formatWhen(item.assignment.dueAt)}` : dueSoon ? `Due soon · ${formatWhen(item.assignment.dueAt)}` : `Due ${formatWhen(item.assignment.dueAt)}`;
                  return (
                    <WorkRow
                      key={item.assignment.id}
                      href="/assignments"
                      title={item.assignment.title}
                      detail={label}
                      tone={overdue ? 'danger' : dueSoon ? 'warning' : 'muted'}
                    />
                  );
                })}
                {tests.map((test) => (
                  <WorkRow key={test.id} href="/assessments" title={test.title} detail={`Published assessment · ${test.maxMarks} marks`} />
                ))}
              </WorkList>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recorded skill scores</CardTitle>
              <CardDescription>These appear only after a trainer records them. Nothing here is estimated.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {skills.length === 0 && <p className="text-sm text-muted-foreground">No trainer score has been recorded yet.</p>}
              {skills.map((skill) => {
                const value = skill.score != null && skill.maxScore ? Math.min(100, (Number(skill.score) / Number(skill.maxScore)) * 100) : 0;
                return (
                  <div key={skill.skill} className="space-y-1">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-medium">{skill.skill}</span>
                      <span className="text-muted-foreground">{skill.score ?? '—'} / {skill.maxScore ?? '—'}</span>
                    </div>
                    {skill.score != null && skill.maxScore ? <Progress value={value} /> : null}
                    {skill.comments && <p className="text-xs text-muted-foreground">{skill.comments}</p>}
                  </div>
                );
              })}
              <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                <p>{comparison?.preScore == null ? 'Pre-training waits for your trainer to save a grade on a Pre-training assessment.' : `${comparison.preTitle}: ${comparison.preScore} / ${comparison.preMax}${comparison.preGradedBy ? ` • ${comparison.preGradedBy}` : ''}`}</p>
                <p>{comparison?.postScore == null ? 'Post-training waits for your trainer to save a grade on a Post-training assessment.' : `${comparison.postTitle}: ${comparison.postScore} / ${comparison.postMax}${comparison.postGradedBy ? ` • ${comparison.postGradedBy}` : ''}`}</p>
              </div>
              <Button asChild size="sm" variant="outline"><Link to="/progress">Open my progress</Link></Button>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Recognition</CardTitle>
                <CardDescription>Points already earned. They do not change marks or certificates.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-2xl font-semibold">{points ?? 0} points</p>
                {badges.length === 0 && <p className="text-sm text-muted-foreground">No badge earned yet.</p>}
                {badges.map((badge) => <p key={badge.code} className="text-sm">{badge.title}</p>)}
                <Button asChild size="sm" variant="outline"><Link to="/recognition">Open recognition</Link></Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Feedback you sent</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {feedback.length === 0 && <p className="text-sm text-muted-foreground">You have not sent feedback yet.</p>}
                {feedback.map((item) => (
                  <p key={item.id} className="text-sm">{item.rating}/5{item.comments ? ` · ${item.comments}` : ''}</p>
                ))}
                <Button asChild size="sm" variant="outline"><Link to="/feedback">Give feedback</Link></Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Certificate</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {certificates.length === 0 && <p className="text-sm text-muted-foreground">No certificate has been issued yet.</p>}
                {certificates.map((item) => (
                  <p key={item.code} className="text-sm">{item.programmeName} · {item.code}</p>
                ))}
                <Button asChild size="sm" variant="outline"><Link to="/certificates">My certificates</Link></Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
