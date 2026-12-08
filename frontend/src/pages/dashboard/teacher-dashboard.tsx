import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Banner } from '@/components/shared/banner';
import { LoadingState } from '@/components/shared/loading-state';
import { Progress } from '@/components/ui/progress';
import { CheckSquare, PlayCircle } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { SessionRow } from '@/hooks/use-overview';
import { clock, formatDay, greeting, localIsoDate, percent, settled } from './format';
import { WorkList, WorkRow } from './dashboard-parts';

interface FollowUp { registerNumber: string; fullName: string; batchName: string; attendancePercentage: number; reasons: string[]; }
interface BatchProgress { batchName: string; attendanceRate: number; sessionsCompleted: number; sessionsPlanned: number; students: number; }
interface FeedbackItem { id: string; studentName?: string; rating: number; comments?: string; isAnonymous?: boolean; }
interface Note { id: string; title: string; message: string; }

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const today = localIsoDate();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [pending, setPending] = useState(0);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [batches, setBatches] = useState<BatchProgress[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = async (initial = false) => {
    if (initial) setLoading(true);
    try {
      const me = await apiGet<{ id: string }>('/teachers/me');
      const [sessionResult, pendingResult, followResult, performanceResult, feedbackResult, noteResult] = await Promise.allSettled([
        apiGet<SessionRow[]>(`/timetable/teacher/${me.id}`),
        apiGet<number>('/assignments/pending-count'),
        apiGet<FollowUp[]>('/reports/follow-up'),
        apiGet<{ batches: BatchProgress[] }>('/reports/performance'),
        apiGet<FeedbackItem[]>('/feedback'),
        apiGet<Note[]>('/notifications'),
      ]);
      setSessions(settled(sessionResult, []));
      setPending(settled(pendingResult, 0) ?? 0);
      setFollowUps(settled(followResult, []));
      setBatches(settled(performanceResult, { batches: [] }).batches ?? []);
      setFeedback(settled(feedbackResult, []).slice(0, 3));
      setNotes(settled(noteResult, []).slice(0, 3));
      if (sessionResult.status === 'rejected') setError(getErrorMessage(sessionResult.reason));
      else setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  const start = async (id: string) => {
    setBusyId(id);
    setNotice('');
    try {
      await apiSend('post', `/sessions/${id}/start`);
      setNotice('Session started. You can mark attendance now.');
      await load(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const todaySessions = sessions.filter((session) => session.sessionDate === today && session.status !== 'CANCELLED');
  const laterSessions = sessions
    .filter((session) => session.sessionDate > today && session.status !== 'CANCELLED' && session.status !== 'COMPLETED')
    .slice(0, 4);
  const batchNames = [...new Set(batches.map((batch) => batch.batchName).concat(sessions.map((session) => session.batchName)))];
  const name = user?.firstName || 'trainer';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${name}`}
        description={`${formatDay(today)} · ${batchNames.length ? batchNames.join(', ') : 'No batch is on your timetable yet'}`}
      >
        <Button asChild size="sm" variant="outline">
          <Link to="/assignments">Review submissions{pending > 0 ? ` (${pending})` : ''}</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/attendance/mark"><CheckSquare className="mr-2 h-4 w-4" /> Mark attendance</Link>
        </Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      {loading && <LoadingState />}

      {!loading && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Today and what comes next</CardTitle>
                <CardDescription>Start the class, then mark attendance for that session.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {todaySessions.length === 0 && laterSessions.length === 0 && (
                  <p className="text-sm text-muted-foreground">No upcoming session is assigned to you.</p>
                )}
                {todaySessions.map((session) => (
                  <SessionLine key={session.id} session={session} busy={busyId === session.id} onStart={() => start(session.id)} canStart highlight />
                ))}
                {laterSessions.map((session) => (
                  <SessionLine key={session.id} session={session} busy={busyId === session.id} onStart={() => start(session.id)} />
                ))}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Waiting on you</CardTitle>
                  <CardDescription>Scores, attendance follow-up, and notices for your batches.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <WorkList empty="No submission is waiting for a score.">
                    {pending > 0 && (
                      <WorkRow href="/assignments" title={`${pending} submission${pending === 1 ? '' : 's'} to score`} detail="Open assignments and record marks" tone="warning" />
                    )}
                  </WorkList>
                  <WorkList empty="No student in your batches is on the follow-up list.">
                    {followUps.slice(0, 4).map((student) => (
                      <WorkRow
                        key={student.registerNumber}
                        href="/reports"
                        title={`${student.fullName} · ${student.batchName}`}
                        detail={`${percent(student.attendancePercentage)} attendance · ${(student.reasons ?? []).join(', ') || 'Needs a check'}`}
                        tone="warning"
                      />
                    ))}
                  </WorkList>
                  <WorkList empty="No notices on your account.">
                    {notes.map((note) => (
                      <WorkRow key={note.id} href="/support" title={note.title} detail={note.message} />
                    ))}
                  </WorkList>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Your batches</CardTitle>
              <CardDescription>Attendance and completed sessions for the batches on your timetable.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {batches.length === 0 && <p className="text-sm text-muted-foreground">Delivery figures appear after a batch is on your timetable.</p>}
              {batches.map((batch) => {
                const ratio = batch.sessionsPlanned ? Math.min(100, (batch.sessionsCompleted / batch.sessionsPlanned) * 100) : 0;
                return (
                  <div key={batch.batchName} className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-medium">{batch.batchName}</p>
                      <p className="text-xs text-muted-foreground">{batch.students} students · {percent(batch.attendanceRate)} attendance · {batch.sessionsCompleted}/{batch.sessionsPlanned} sessions</p>
                    </div>
                    <Progress value={ratio} />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent feedback</CardTitle>
                <CardDescription>Latest comments from sessions you can access.</CardDescription>
              </div>
              <Button asChild size="sm" variant="outline"><Link to="/feedback">Open feedback</Link></Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {feedback.length === 0 && <p className="text-sm text-muted-foreground">No session feedback yet.</p>}
              {feedback.map((item) => (
                <div key={item.id}>
                  <p className="text-sm font-medium">{item.isAnonymous ? 'Anonymous' : item.studentName || 'Student'} · {item.rating}/5</p>
                  <p className="text-sm text-muted-foreground">{item.comments || 'No written comment.'}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

function SessionLine({ session, busy, onStart, highlight = false, canStart = false }: { session: SessionRow; busy: boolean; onStart: () => void; highlight?: boolean; canStart?: boolean }) {
  const startable = canStart && session.status === 'SCHEDULED';
  return (
    <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${highlight ? 'border-primary/30 bg-accent/40' : 'bg-card'}`}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{session.moduleTitle || 'Session'}</span>
          <StatusBadge status={session.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {session.batchName} · {formatDay(session.sessionDate)} · {clock(session.startTime)}–{clock(session.endTime)} · {session.roomName || 'Room not set'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button asChild size="sm" variant={session.status === 'IN_PROGRESS' ? 'default' : 'outline'}>
          <Link to={`/attendance/mark?sessionId=${session.id}`}>Attendance</Link>
        </Button>
        {startable && (
          <Button size="sm" disabled={busy} onClick={onStart}>
            <PlayCircle className="mr-2 h-4 w-4" /> {busy ? 'Starting…' : 'Start class'}
          </Button>
        )}
      </div>
    </div>
  );
}
