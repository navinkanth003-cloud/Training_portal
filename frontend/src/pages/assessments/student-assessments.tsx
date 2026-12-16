import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Banner } from '@/components/shared/banner';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyQueue, QueueBadge, QueueHeading, SummaryTiles, formatWhen } from '@/components/shared/queue';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { enterExamFullscreen, ExamPaper, ExamRoom } from './exam-room';

interface Template {
  id: string;
  title: string;
  assessmentType: string;
  maxMarks: number;
  status: string;
  timeLimitMinutes?: number;
  instructions?: string;
  examMode?: string;
  navigation?: string;
  focusPolicy?: string;
  focusLimit?: number;
  maxAttempts?: number;
  passMarks?: number;
  availableFrom?: string;
  availableUntil?: string;
  createdByName?: string;
  availableFrom?: string;
  availableUntil?: string;
  questions?: { id: string; questionType: string }[];
  scoreReveal?: string;
  releaseAnswers?: boolean;
}

interface Attempt {
  id: string;
  templateId: string;
  totalScore?: number | null;
  status: string;
  scoreVisible?: boolean;
  scoreAvailableAt?: string;
  autoGraded?: boolean;
  passed?: boolean | null;
  attemptNumber?: number;
  completedAt?: string;
  deadlineAt?: string | null;
}

interface ResultAnswer {
  questionText: string;
  questionType: string;
  yourAnswer?: string | null;
  correctAnswer?: string | null;
  marks?: number | null;
  marksAwarded?: number | null;
}

interface AttemptResult {
  attemptId: string;
  title: string;
  totalScore?: number | null;
  maxMarks?: number | null;
  passed?: boolean | null;
  trainerComments?: string | null;
  answersReleased: boolean;
  answers: ResultAnswer[];
}

const typeLabel: Record<string, string> = { PRE_TRAINING: 'Pre-training', POST_TRAINING: 'Post-training', MODULE: 'Module', ASSIGNMENT: 'Assignment' };

const readable = (value?: string | null) => {
  if (!value) return '';
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.join(', ');
  } catch {
    return value;
  }
  return value;
};
const focusLabel: Record<string, string> = { OFF: 'Focus monitoring is off', WARN: 'Leaving the page shows a warning', FLAG: 'Repeated focus changes are flagged for the trainer', AUTOSUBMIT: 'Too many focus changes submit the attempt' };

export const StudentAssessments: React.FC = () => {
  const [rows, setRows] = useState<Template[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Template | null>(null);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [page, mine] = await Promise.all([
        apiGet<SpringPage<Template>>('/assessments/templates', { page: 0, size: 200 }),
        apiGet<Attempt[]>('/assessments/attempts/mine'),
      ]);
      setRows(rowsOf(page).filter((item) => item.status === 'PUBLISHED'));
      setAttempts(mine ?? []);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const start = async (template: Template) => {
    setNotice('');
    try {
      enterExamFullscreen();
      const next = await apiSend<ExamPaper>('post', `/assessments/attempts/start?templateId=${template.id}`);
      setPending(null);
      setPaper(next);
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(null);
      await load();
    }
  };

  const latest = (templateId: string) => attempts.filter((item) => String(item.templateId) === String(templateId)).sort((a, b) => (b.attemptNumber || 0) - (a.attemptNumber || 0))[0];

  const openResult = async (attemptId: string) => {
    try {
      setResult(await apiGet<AttemptResult>(`/assessments/attempts/${attemptId}/result`));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My assessments" />
      <Banner error={error} notice={notice} />
      {error && <Button size="sm" variant="outline" onClick={() => load()}>Try again</Button>}
      {loading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}
      {!loading && rows.length === 0 && <EmptyQueue title="No assessments yet." />}
      {!loading && rows.length > 0 && (() => {
        const grouped = {
          continue: rows.filter((template) => latest(template.id)?.status === 'IN_PROGRESS'),
          upcoming: rows.filter((template) => {
            const attempt = latest(template.id);
            const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
            const examClosed = template.examMode === 'EXAM' && finished > 0;
            return attempt?.status !== 'IN_PROGRESS' && !examClosed && finished < (template.maxAttempts || 1);
          }),
          completed: rows.filter((template) => {
            const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
            const examClosed = template.examMode === 'EXAM' && finished > 0;
            return latest(template.id)?.status !== 'IN_PROGRESS' && (examClosed || finished >= (template.maxAttempts || 1));
          }),
        };
        return (
          <>
            <SummaryTiles tiles={[
              { label: 'Upcoming', value: grouped.upcoming.length, unit: 'assessments', emphasis: grouped.continue.length === 0 },
              { label: 'In progress', value: grouped.continue.length, unit: 'to continue', emphasis: grouped.continue.length > 0 },
              { label: 'Completed', value: grouped.completed.length, unit: 'assessments' },
            ]} />
            {([
              { key: 'continue' as const, title: 'Continue', emptyTitle: 'Nothing to continue.' },
              { key: 'upcoming' as const, title: 'Upcoming', emptyTitle: 'Nothing is waiting for you to start.' },
              { key: 'completed' as const, title: 'Completed', emptyTitle: 'No completed assessments yet.' },
            ]).map((group) => (
              <section key={group.key} className="space-y-3">
                <QueueHeading title={group.title} />
                {grouped[group.key].length === 0 && <EmptyQueue title={group.emptyTitle} />}
                <div className="grid gap-4">
                  {grouped[group.key].map((template) => {
                    const attempt = latest(template.id);
                    const inProgress = attempt?.status === 'IN_PROGRESS';
                    const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
                    const examClosed = template.examMode === 'EXAM' && finished > 0;
                    const canStart = inProgress || (!examClosed && finished < (template.maxAttempts || 1));
                    const windowLabel = template.availableFrom || template.availableUntil
                      ? `${template.availableFrom ? formatWhen(template.availableFrom) : 'Open'}${template.availableUntil ? ` – ${formatWhen(template.availableUntil)}` : ''}`
                      : '';
                    const badge = inProgress ? 'In progress' : group.key === 'completed' ? 'Completed' : 'To do';
                    return (
                      <Card key={template.id} className="transition-colors hover:border-primary/40">
                        <CardHeader>
                          <div className="flex items-start justify-between gap-2">
                            <CardTitle className="text-base">{template.title}</CardTitle>
                            <QueueBadge tone={inProgress ? 'attention' : group.key === 'completed' ? 'done' : 'neutral'}>{badge}</QueueBadge>
                          </div>
                          <CardDescription>
                            {typeLabel[template.assessmentType] || template.assessmentType} · {template.examMode === 'EXAM' ? 'Exam' : 'Practice'} · {template.maxMarks} marks
                            {template.timeLimitMinutes ? ` · ${template.timeLimitMinutes} min` : ''} · {template.questions?.length || 0} questions
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <p>Set by {template.createdByName || 'your trainer'}.</p>
                          {windowLabel && <p className="text-muted-foreground">{windowLabel}</p>}
                          {attempt && attempt.scoreVisible && attempt.totalScore != null && <p className="tabular-nums">Score: {attempt.totalScore}{attempt.passed == null ? '' : attempt.passed ? ' · Passed' : ' · Not passed'}</p>}
                          {attempt && attempt.status !== 'IN_PROGRESS' && attempt.scoreVisible === false && <p className="text-muted-foreground">Submitted{attempt.completedAt ? ` ${formatWhen(attempt.completedAt)}` : ''}</p>}
                          <div className="flex flex-col gap-2 sm:flex-row">
                            {canStart && <Button size="sm" className="min-h-10 w-full sm:w-auto" onClick={() => setPending(template)}>{inProgress ? 'Continue' : 'Start'}</Button>}
                            {attempt && !inProgress && <Button size="sm" variant="outline" className="min-h-10 w-full sm:w-auto" onClick={() => openResult(attempt.id)}>View result</Button>}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ))}
          </>
        );
      })()}

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{pending?.title}</DialogTitle></DialogHeader>
          {pending && (
            <div className="grid gap-2 text-sm">
              <p>{pending.instructions || 'Read each question, then submit before you leave.'}</p>
              <p>Trainer: {pending.createdByName || 'Your trainer'}</p>
              <p>Duration: {pending.timeLimitMinutes ? `${pending.timeLimitMinutes} minutes` : 'No fixed timer'} • {pending.maxMarks} marks{pending.passMarks != null ? ` • Pass mark ${pending.passMarks}` : ''}</p>
              <p>Questions: {pending.questions?.length || 0}. {pending.navigation === 'SEQUENTIAL' ? 'In order, and you cannot go back.' : 'You can move between questions.'}</p>
              <p>{focusLabel[pending.focusPolicy || 'OFF'] || focusLabel.OFF}{pending.focusLimit ? ` after ${pending.focusLimit} events` : ''}.</p>
              <p>A browser cannot lock your device. Focus changes are warnings for the trainer, not a cheating judgement.</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Not yet</Button>
            <Button onClick={() => pending && void start(pending)}>{latest(pending?.id || '')?.status === 'IN_PROGRESS' ? 'Resume exam' : 'Start exam'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(result)} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>{result?.title || 'Result'}</DialogTitle></DialogHeader>
          {result && (
            <div className="space-y-3 text-sm">
              {result.answersReleased && result.totalScore != null && <p>Score: {result.totalScore}{result.maxMarks != null ? ` / ${result.maxMarks}` : ''}{result.passed == null ? '' : result.passed ? ' • Passed' : ' • Not passed'}</p>}
              {!result.answersReleased && <p>The score and the correct choices stay hidden until the release time, or until the trainer finishes grading.</p>}
              {result.trainerComments && <p>Trainer: {result.trainerComments}</p>}
              {result.answers.map((answer, index) => (
                <div key={`${answer.questionText}-${index}`} className="space-y-1 rounded border p-3">
                  <p className="font-medium">{index + 1}. {answer.questionText}</p>
                  <p>Your answer: {readable(answer.yourAnswer) || 'No answer'}</p>
                  {answer.correctAnswer && <p>Correct answer: {readable(answer.correctAnswer)}</p>}
                  {answer.marksAwarded != null && <p>Marks: {answer.marksAwarded}{answer.marks != null ? ` / ${answer.marks}` : ''}</p>}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {paper && (
        <ExamRoom
          paper={paper}
          onClose={(message) => {
            if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
            setPaper(null);
            setNotice(message);
            void load();
          }}
        />
      )}
    </div>
  );
};
