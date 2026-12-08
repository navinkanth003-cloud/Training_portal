import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Banner } from '@/components/shared/banner';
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
      <PageHeader title="My assessments" description="Open an assessment to read the rules, then start. Exam mode keeps a timer and saves each answer as you go." />
      <Banner error={error} notice={notice} />
      {loading && <p className="text-sm text-muted-foreground">Loading assessments…</p>}
      {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground">No published assessment yet.</p>}
      {!loading && rows.length > 0 && [
        { title: 'In progress', items: rows.filter((template) => latest(template.id)?.status === 'IN_PROGRESS') },
        { title: 'Ready to start', items: rows.filter((template) => {
          const attempt = latest(template.id);
          const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
          const examClosed = template.examMode === 'EXAM' && finished > 0;
          return attempt?.status !== 'IN_PROGRESS' && !examClosed && finished < (template.maxAttempts || 1);
        }) },
        { title: 'Submitted', items: rows.filter((template) => {
          const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
          const examClosed = template.examMode === 'EXAM' && finished > 0;
          return latest(template.id)?.status !== 'IN_PROGRESS' && (examClosed || finished >= (template.maxAttempts || 1));
        }) },
      ].map((group) => (
        <section key={group.title} className="space-y-3">
          <h2 className="text-sm font-semibold">{group.title}</h2>
          {group.items.length === 0 && <p className="text-sm text-muted-foreground">Nothing in this group.</p>}
          <div className="grid gap-4">
            {group.items.map((template) => {
              const attempt = latest(template.id);
              const inProgress = attempt?.status === 'IN_PROGRESS';
              const finished = attempts.filter((item) => String(item.templateId) === String(template.id) && item.status !== 'IN_PROGRESS').length;
              const examClosed = template.examMode === 'EXAM' && finished > 0;
              const canStart = inProgress || (!examClosed && finished < (template.maxAttempts || 1));
              const formats = Array.from(new Set((template.questions ?? []).map((question) => question.questionType))).join(', ') || 'Written response';
              return (
                <Card key={template.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{template.title}</CardTitle>
                      <StatusBadge status={inProgress ? 'IN_PROGRESS' : attempt?.status || 'NOT_STARTED'} />
                    </div>
                    <CardDescription>
                      {typeLabel[template.assessmentType] || template.assessmentType} • {template.examMode === 'EXAM' ? 'Exam' : 'Practice'} • {template.maxMarks} marks
                      {template.timeLimitMinutes ? ` • ${template.timeLimitMinutes} min` : ''} • {template.questions?.length || 0} questions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p>Set by {template.createdByName || 'your trainer'}.</p>
                    {attempt && attempt.scoreVisible && attempt.totalScore != null && <p>Score: {attempt.totalScore}{attempt.passed == null ? '' : attempt.passed ? ' • Passed' : ' • Not passed'}</p>}
                    {attempt && attempt.status !== 'IN_PROGRESS' && attempt.scoreVisible === false && <p>Submitted{attempt.completedAt ? ` at ${attempt.completedAt.replace('T', ' ').slice(0, 16)}` : ''}. The score appears {attempt.scoreAvailableAt ? `at ${attempt.scoreAvailableAt.replace('T', ' ').slice(0, 16)}` : 'after the trainer grades it'}.</p>}
                    <p className="text-muted-foreground">Answers: {formats}</p>
                    <div className="flex flex-wrap gap-2">
                      {canStart && <Button size="sm" onClick={() => setPending(template)}>{inProgress ? 'Resume' : 'View rules and start'}</Button>}
                      {attempt && !inProgress && <Button size="sm" variant="outline" onClick={() => openResult(attempt.id)}>View result</Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ))}

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{pending?.title}</DialogTitle></DialogHeader>
          {pending && (
            <div className="grid gap-2 text-sm">
              <p>{pending.instructions || 'Read each question, then submit before you leave.'}</p>
              <p>Trainer: {pending.createdByName || 'Your trainer'}</p>
              <p>Duration: {pending.timeLimitMinutes ? `${pending.timeLimitMinutes} minutes` : 'No fixed timer'} • {pending.maxMarks} marks{pending.passMarks != null ? ` • Pass mark ${pending.passMarks}` : ''}</p>
              <p>Questions: {pending.questions?.length || 0}. Navigation: {pending.navigation === 'SEQUENTIAL' ? 'in order, without going back' : 'you can move between questions'}.</p>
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
