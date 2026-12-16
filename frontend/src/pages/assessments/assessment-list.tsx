import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyQueue, Meter, QueueBadge, QueueHeading, SummaryTiles, formatWhen } from '@/components/shared/queue';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus } from 'lucide-react';
import { apiDownload, apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { StudentAssessments } from './student-assessments';
import { Textarea } from '@/components/ui/textarea';
import { isAudioFile, RemoteAudio, RemoteImage } from '@/components/shared/voice-recorder';
import { importSummary, questionsFromSheet, QUIZ_SAMPLE } from './question-import';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

interface Criterion { id: string; criterionName: string; maxMarks: number; description?: string; }
interface Question { id: string; questionText: string; questionType: string; options?: string; hasImage?: boolean; sortOrder?: number; }
interface Template { id: string; title: string; assessmentType: string; maxMarks: number; timeLimitMinutes?: number; status: string; targetStudentName?: string; createdByName?: string; criteria?: Criterion[]; questions?: Question[]; hasPromptAudio?: boolean; scoreReveal?: string; scoreRevealMinutes?: number; audienceLabel?: string; examMode?: string; instructions?: string; navigation?: string; focusPolicy?: string; maxAttempts?: number; passMarks?: number; waitingToGrade?: number; inProgressCount?: number; gradedCount?: number; createdAt?: string; availableFrom?: string; availableUntil?: string; }
type ReviewBucket = 'WAITING' | 'LIVE' | 'GRADED' | 'SUBMITTED';
interface Programme { id: string; name: string; }
interface Student { id: string; fullName: string; registerNumber: string; batchName?: string; }
interface AttemptAnswer { answerId?: string; questionId?: string; questionText: string; answerText?: string; fileName?: string; questionType?: string; marks?: number; marksAwarded?: number; correctAnswer?: string; hasImage?: boolean; hasAudio?: boolean; }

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
interface DraftQuestion { key: string; type: string; text: string; choices: string[]; correct: string; corrects: string[]; marks: string; explanation?: string; image: File | null; audio: File | null; }

const questionKind: Record<string, string> = {
  MCQ: 'Single choice',
  MULTI: 'Multiple select',
  TRUE_FALSE: 'True or false',
  SHORT_ANSWER: 'Short answer',
  PARAGRAPH: 'Long answer',
  FILE: 'File upload',
  SPEAK: 'Spoken answer',
  IMAGE: 'Picture question',
  LISTEN: 'Listening',
};

function questionKindLabel(type: string) {
  return questionKind[type] || type;
}

const QuestionImagePreview: React.FC<{ file: File }> = ({ file }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  if (!url) return null;
  return <img src={url} alt="" className="max-h-40 w-full rounded-md border bg-muted object-contain" />;
};

function blankQuestion(type = 'MCQ'): DraftQuestion {
  return { key: `${Date.now()}-${Math.random()}`, type, text: '', choices: ['', '', '', ''], correct: '', corrects: [], marks: '', image: null, audio: null };
}

function questionMarkProblem(questions: DraftQuestion[], maxMarks: string): string {
  const total = Number(maxMarks);
  if (!maxMarks.trim() || Number.isNaN(total) || total <= 0) return 'Enter a total mark greater than 0.';
  let explicit = 0;
  let blanks = 0;
  for (const question of questions) {
    const raw = question.marks.trim();
    if (!raw) {
      blanks += 1;
      continue;
    }
    const value = Number(raw);
    if (Number.isNaN(value) || value < 0) return 'Enter a mark of 0 or more for each question.';
    if (value > total) return `A question cannot be worth more than the total of ${total}.`;
    explicit += value;
  }
  if (explicit > total) return `Question marks add up to ${explicit}, which is more than the total of ${total}.`;
  if (blanks > 0 && explicit >= total) return `The marks already use the whole total of ${total}. Lower a question before leaving another one blank.`;
  return '';
}
interface SubmittedAttempt { id: string; studentName: string; totalScore?: number | null; maxMarks?: number; status: string; trainerComments?: string; answers?: AttemptAnswer[]; autoGraded?: boolean; focusCount?: number; flagged?: boolean; autoSubmitReason?: string; startedAt?: string; completedAt?: string; }

export const AssessmentListPage: React.FC = () => {
  const { hasRole } = useAuth();
  if (hasRole('STUDENT')) return <StudentAssessments />;
  return <StaffAssessmentList />;
};

const StaffAssessmentList: React.FC = () => {
  const { hasRole } = useAuth();
  const seesEveryTrainer = hasRole(['COLLEGE_ADMIN', 'VENDOR_ADMIN']);
  const [rows, setRows] = useState<Template[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Template | null>(null);
  const [builderStep, setBuilderStep] = useState(1);
  const [form, setForm] = useState({
    programmeId: '', title: '', instructions: '', assessmentType: 'MODULE', maxMarks: '20', timeLimitMinutes: '30', audience: 'ALL', studentIds: [] as string[],
    questions: [blankQuestion()],
    scoreReveal: 'IMMEDIATE', scoreRevealMinutes: '30',
    examMode: 'PRACTICE', passMarks: '', maxAttempts: '1', shuffleQuestions: false, navigation: 'FREE', focusPolicy: 'OFF', focusLimit: '3', releaseAnswers: false,
  });
  const [groupBatch, setGroupBatch] = useState('');
  const [sheetText, setSheetText] = useState('');
  const [attempts, setAttempts] = useState<SubmittedAttempt[]>([]);
  const [reviewBucket, setReviewBucket] = useState<ReviewBucket>('WAITING');
  const [reviewQuery, setReviewQuery] = useState('');
  const [reviewId, setReviewId] = useState('');
  const [grades, setGrades] = useState<Record<string, { score: string; comments: string }>>({});
  const [questionMarks, setQuestionMarks] = useState<Record<string, Record<string, string>>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('ALL');
  const [trainerFilter, setTrainerFilter] = useState('ALL');
  const [archiveLimit, setArchiveLimit] = useState(6);

  const load = async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [page, programmePage, studentPage] = await Promise.all([
        apiGet<SpringPage<Template>>('/assessments/templates', { page: 0, size: 200 }),
        apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
        hasRole('TEACHER')
          ? apiGet<Student[]>('/teachers/me/students')
          : apiGet<SpringPage<Student>>('/students', { page: 0, size: 200 }),
      ]);
      const nextProgrammes = rowsOf(programmePage);
      const nextStudents = Array.isArray(studentPage) ? studentPage : rowsOf(studentPage);
      setRows(rowsOf(page));
      setProgrammes(nextProgrammes);
      setStudents(nextStudents);
      setGroupBatch((current) => current || nextStudents.find((student) => student.batchName)?.batchName || nextStudents[0]?.batchName || '');
      setForm((currentForm) => ({ ...currentForm, programmeId: currentForm.programmeId || nextProgrammes[0]?.id || '' }));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      const questions = await Promise.all(form.questions.map(async (question) => ({
        questionText: question.text,
        questionType: question.type,
        options: question.type === 'MCQ' || question.type === 'MULTI' ? question.choices.map((choice) => choice.trim()).filter(Boolean).join('\n') : undefined,
        correctAnswer: question.type === 'MULTI' ? JSON.stringify(question.corrects) : question.correct || undefined,
        explanation: question.explanation || undefined,
        marks: question.marks ? Number(question.marks) : undefined,
        scoring: question.type === 'MULTI' ? 'PARTIAL' : 'ALL_OR_NOTHING',
        imageFileName: question.image?.name,
        imageBase64: question.image ? await fileToBase64(question.image) : undefined,
        audioFileName: question.audio?.name,
        audioBase64: question.audio ? await fileToBase64(question.audio) : undefined,
      })));
      await apiSend<Template>('post', '/assessments/templates', {
        programmeId: form.programmeId,
        title: form.title,
        instructions: form.instructions,
        assessmentType: form.assessmentType,
        maxMarks: Number(form.maxMarks),
        timeLimitMinutes: form.timeLimitMinutes ? Number(form.timeLimitMinutes) : undefined,
        passMarks: form.passMarks ? Number(form.passMarks) : undefined,
        maxAttempts: Number(form.maxAttempts) || 1,
        shuffleQuestions: form.shuffleQuestions,
        navigation: form.navigation,
        focusPolicy: form.examMode === 'EXAM' ? form.focusPolicy : 'OFF',
        focusLimit: Number(form.focusLimit) || 3,
        releaseAnswers: form.releaseAnswers,
        examMode: form.examMode,
        questions,
        scoreReveal: form.scoreReveal,
        scoreRevealMinutes: form.scoreReveal === 'CUSTOM' ? Number(form.scoreRevealMinutes) : undefined,
        ...(form.audience === 'GROUP' ? { studentIds: form.studentIds } : {}),
      });
      setNotice('Assessment published.');
      setBuilderStep(1);
      setForm((current) => ({ ...current, title: '', instructions: '', questions: [blankQuestion()], audience: 'ALL', studentIds: [] }));
      setOpen(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openTemplate = async (id: string, bucket?: ReviewBucket) => {
    try {
      const [detail, submitted] = await Promise.all([
        apiGet<Template>(`/assessments/templates/${id}`),
        apiGet<SubmittedAttempt[]>(`/assessments/templates/${id}/attempts`),
      ]);
      setCurrent(detail);
      const nextAttempts = Array.isArray(submitted) ? submitted : [];
      setAttempts(nextAttempts);
      const statusOf = (attempt: SubmittedAttempt) => (attempt.status || '').toUpperCase();
      const waiting = nextAttempts.filter((attempt) => statusOf(attempt) === 'SUBMITTED' || statusOf(attempt) === 'AUTO_SUBMITTED');
      const live = nextAttempts.filter((attempt) => statusOf(attempt) === 'IN_PROGRESS');
      const graded = nextAttempts.filter((attempt) => statusOf(attempt) === 'EVALUATED');
      const poolFor = (key: ReviewBucket) => key === 'LIVE' ? live : key === 'GRADED' ? graded : key === 'SUBMITTED' ? [...waiting, ...graded] : waiting;
      let nextBucket: ReviewBucket = bucket || (waiting.length ? 'WAITING' : graded.length ? 'GRADED' : 'SUBMITTED');
      if (poolFor(nextBucket).length === 0) {
        nextBucket = waiting.length ? 'WAITING' : graded.length ? 'GRADED' : live.length ? 'LIVE' : 'SUBMITTED';
      }
      setReviewId(poolFor(nextBucket)[0]?.id || '');
      setReviewBucket(nextBucket);
      setGrades(Object.fromEntries((submitted ?? []).map((attempt) => [attempt.id, {
        score: attempt.totalScore == null ? '' : String(attempt.totalScore),
        comments: attempt.trainerComments || '',
      }])));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const markFor = (attempt: SubmittedAttempt, answer: AttemptAnswer) => {
    const edited = answer.questionId ? questionMarks[attempt.id]?.[answer.questionId] : undefined;
    if (edited != null) return edited;
    return answer.marksAwarded != null ? String(answer.marksAwarded) : '';
  };

  const gradeAttempt = async (attempt: SubmittedAttempt) => {
    if (!current) return;
    const questions = (attempt.answers ?? []).filter((answer) => answer.questionId).map((answer) => ({
      questionId: answer.questionId,
      marks: Number(markFor(attempt, answer)),
    }));
    try {
      await apiSend('put', `/assessments/attempts/${attempt.id}/grade`, {
        comments: grades[attempt.id]?.comments || '',
        questions,
      });
      setQuestionMarks((currentMarks) => {
        const next = { ...currentMarks };
        delete next[attempt.id];
        return next;
      });
      setNotice('Grade saved. The total is the sum of the question marks.');
      await openTemplate(current.id);
      await load(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const attemptIsDirty = (attempt: SubmittedAttempt) => {
    const edited = questionMarks[attempt.id];
    if (edited) {
      for (const [questionId, value] of Object.entries(edited)) {
        const answer = (attempt.answers ?? []).find((item) => item.questionId === questionId);
        const saved = answer?.marksAwarded != null ? String(answer.marksAwarded) : '';
        if (value !== saved) return true;
      }
    }
    return (grades[attempt.id]?.comments ?? '') !== (attempt.trainerComments || '');
  };

  const selectReview = (id: string) => {
    const currentAttempt = attempts.find((item) => item.id === reviewId);
    if (currentAttempt && currentAttempt.id !== id && attemptIsDirty(currentAttempt) && !window.confirm('You have unsaved marks on this student. Leave without saving?')) return;
    setReviewId(id);
  };

  const removeTemplate = async (template: Template) => {
    if (!window.confirm(`Delete "${template.title}"? Submissions and grades for this assessment are removed too.`)) return;
    try {
      await apiSend('delete', `/assessments/templates/${template.id}`);
      if (current?.id === template.id) setCurrent(null);
      setNotice('Assessment deleted.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Assessments">
        <Button size="sm" className="min-h-10" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> New assessment</Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      {error && <Button size="sm" variant="outline" onClick={() => load()}>Try again</Button>}
      {loading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      )}
      {!loading && rows.length === 0 && <EmptyQueue title="No assessments created yet." />}
      {!loading && rows.length > 0 && (() => {
        const audiences = Array.from(new Set(rows.map((template) => template.audienceLabel || 'Scheduled batches')));
        const trainers = Array.from(new Set(rows.map((template) => template.createdByName || 'a trainer')));
        const filtered = rows.filter((template) => {
          const needle = query.trim().toLowerCase();
          if (needle && !`${template.title} ${template.createdByName || ''}`.toLowerCase().includes(needle)) return false;
          if (audienceFilter !== 'ALL' && (template.audienceLabel || 'Scheduled batches') !== audienceFilter) return false;
          if (trainerFilter !== 'ALL' && (template.createdByName || 'a trainer') !== trainerFilter) return false;
          return true;
        });
        const needs = filtered.filter((template) => (template.waitingToGrade || 0) > 0);
        const live = filtered.filter((template) => !(template.waitingToGrade) && ((template.inProgressCount || 0) > 0 || !(template.gradedCount)));
        const done = filtered.filter((template) => !(template.waitingToGrade) && !(template.inProgressCount) && (template.gradedCount || 0) > 0);
        const toGrade = filtered.reduce((sum, template) => sum + (template.waitingToGrade || 0), 0);
        return (
          <>
            <SummaryTiles tiles={[
              { label: 'To grade', value: toGrade, unit: 'submissions', emphasis: true },
              { label: 'In progress', value: live.length, unit: 'assessments' },
              { label: 'Graded', value: done.length, unit: 'assessments' },
            ]} />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Input className="h-11 sm:max-w-xs" value={query} placeholder="Search by title" aria-label="Search assessments by title" onChange={(event) => setQuery(event.target.value)} />
              <Select value={audienceFilter} onValueChange={setAudienceFilter}>
                <SelectTrigger className="h-11 sm:w-56" aria-label="Filter by batch"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All batches</SelectItem>
                  {audiences.map((audience) => <SelectItem key={audience} value={audience}>{audience}</SelectItem>)}
                </SelectContent>
              </Select>
              {seesEveryTrainer && (
                <Select value={trainerFilter} onValueChange={setTrainerFilter}>
                  <SelectTrigger className="h-11 sm:w-56" aria-label="Filter by trainer"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All trainers</SelectItem>
                    {trainers.map((trainer) => <SelectItem key={trainer} value={trainer}>{trainer}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </div>
            {filtered.length === 0 && <EmptyQueue title="Nothing matches this search." />}
            {filtered.length > 0 && [
              { key: 'needs', title: 'Needs grading', items: needs },
              { key: 'live', title: 'In progress', items: live },
              { key: 'done', title: 'Graded and earlier', items: done },
            ].map((group) => (
              <section key={group.key} className="space-y-3">
                <QueueHeading title={group.title} />
                {group.items.length === 0 && group.key === 'needs' && <EmptyQueue title="No submissions need grading." />}
                {group.items.length === 0 && group.key === 'live' && <EmptyQueue title="No assessments are out to students right now." />}
                {group.items.length === 0 && group.key === 'done' && <EmptyQueue title="No finished assessments yet." />}
                {group.key === 'done' ? (
                  <div className="space-y-2">
                    {group.items.slice(0, archiveLimit).map((template) => (
                      <div key={template.id} className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{template.title}</p>
                            <QueueBadge tone="done">Graded</QueueBadge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{template.audienceLabel || 'Scheduled batches'} · Set by {template.createdByName || 'a trainer'}{template.createdAt ? ` · ${formatWhen(template.createdAt)}` : ''}</p>
                          <p className="mt-1 text-sm tabular-nums text-muted-foreground">{template.gradedCount || 0} graded</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="min-h-10 w-full sm:w-auto" onClick={() => openTemplate(template.id, 'GRADED')}>View results</Button>
                          <Button size="sm" variant="destructive" onClick={() => removeTemplate(template)}>Delete</Button>
                        </div>
                      </div>
                    ))}
                    {group.items.length > archiveLimit && <Button size="sm" variant="outline" onClick={() => setArchiveLimit((current) => current + 6)}>Load more</Button>}
                  </div>
                ) : (
                  <div className={group.key === 'needs' ? 'grid gap-4' : 'grid gap-4 md:grid-cols-2'}>
                    {group.items.map((template) => {
                      const waiting = template.waitingToGrade || 0;
                      const graded = template.gradedCount || 0;
                      const started = template.inProgressCount || 0;
                      const submitted = waiting + graded;
                      return (
                        <Card key={template.id} className="transition-colors hover:border-primary/40">
                          <CardHeader>
                            <div className="flex items-start justify-between gap-2">
                              <CardTitle className="text-base">{template.title}</CardTitle>
                              <QueueBadge tone={group.key === 'needs' ? 'attention' : 'neutral'}>{group.key === 'needs' ? 'Needs grading' : started || graded ? 'In progress' : 'Published'}</QueueBadge>
                            </div>
                            <CardDescription>
                              {template.examMode === 'EXAM' ? 'Exam' : 'Practice'} · {template.audienceLabel || 'Scheduled batches'} · Set by {template.createdByName || 'a trainer'}
                              {template.availableUntil ? ` · Closes ${formatWhen(template.availableUntil)}` : ''}
                              {template.timeLimitMinutes ? ` · ${template.timeLimitMinutes} min` : ''}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <p className="text-sm tabular-nums text-muted-foreground">
                              {group.key === 'needs'
                                ? `${waiting} awaiting a mark · ${graded} graded · ${started} still in the exam`
                                : started || graded
                                  ? `${started} in the exam · ${graded} already graded`
                                  : 'Published. Students can start it.'}
                            </p>
                            {group.key === 'needs' && <Meter label="Grading progress" value={graded} max={submitted} />}
                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                              <p className="text-sm font-medium">{group.key === 'needs' ? `${waiting} submissions need a mark` : started ? `${started} students have started` : 'Waiting for students to start'}</p>
                              <div className="flex flex-wrap gap-2">
                                <Button size="sm" className="min-h-10 w-full sm:w-auto" onClick={() => openTemplate(template.id, group.key === 'needs' ? undefined : 'LIVE')}>{group.key === 'needs' ? 'Open grading' : 'View progress'}</Button>
                                <Button size="sm" variant="destructive" onClick={() => removeTemplate(template)}>Delete</Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </>
        );
      })()}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden">
          <DialogHeader className="shrink-0 pr-8">
            <DialogTitle>New assessment template</DialogTitle>
            <p className="text-sm text-muted-foreground">Step {builderStep} of 3 · {builderStep === 1 ? 'Details' : builderStep === 2 ? 'Questions' : 'Review'}</p>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            {builderStep === 1 && (
            <>
            <Label>Programme</Label>
            <Select value={form.programmeId} onValueChange={(programmeId) => setForm({ ...form, programmeId })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{programmes.map((programme) => <SelectItem key={programme.id} value={programme.id}>{programme.name}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Who takes it</Label>
            <Select value={form.audience} onValueChange={(audience) => setForm({ ...form, audience, studentIds: audience === 'ALL' ? [] : form.studentIds })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Every student in the scheduled batches</SelectItem>
                <SelectItem value="GROUP">A chosen group</SelectItem>
              </SelectContent>
            </Select>
            {form.audience === 'GROUP' && (
              <div className="grid gap-3">
                <Label>Batch</Label>
                {students.length === 0 && <p className="text-sm text-muted-foreground">No students are on your timetable yet.</p>}
                <div className="grid gap-2">
                  {Array.from(new Set(students.map((student) => student.batchName || 'Unassigned'))).map((batchName) => (
                    <button
                      key={batchName}
                      type="button"
                      className={`rounded-md border px-3 py-3 text-left text-sm ${groupBatch === batchName ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted'}`}
                      onClick={() => setGroupBatch(batchName)}
                    >
                      {batchName}
                    </button>
                  ))}
                </div>
                {groupBatch && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <Label>Students in {groupBatch}</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const ids = students.filter((student) => (student.batchName || 'Unassigned') === groupBatch).map((student) => student.id);
                          const allSelected = ids.every((id) => form.studentIds.includes(id));
                          setForm({
                            ...form,
                            studentIds: allSelected
                              ? form.studentIds.filter((id) => !ids.includes(id))
                              : Array.from(new Set([...form.studentIds, ...ids])),
                          });
                        }}
                      >
                        Select all
                      </Button>
                    </div>
                    <div className="grid gap-2">
                      {students.filter((student) => (student.batchName || 'Unassigned') === groupBatch).map((student) => {
                        const selected = form.studentIds.includes(student.id);
                        return (
                          <button
                            key={student.id}
                            type="button"
                            className={`rounded-md border px-3 py-3 text-left text-sm ${selected ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted'}`}
                            onClick={() => setForm({
                              ...form,
                              studentIds: selected
                                ? form.studentIds.filter((id) => id !== student.id)
                                : [...form.studentIds, student.id],
                            })}
                          >
                            {selected ? 'Selected • ' : ''}{student.registerNumber} • {student.fullName}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-sm text-muted-foreground">{form.studentIds.length} students selected</p>
                  </>
                )}
              </div>
            )}
            <Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Label>Instructions for the student</Label>
            <Textarea value={form.instructions} placeholder="Read every question. You can move between them unless this is a sequential exam." onChange={(event) => setForm({ ...form, instructions: event.target.value })} />
            <Label>Type</Label>
            <Select value={form.assessmentType} onValueChange={(assessmentType) => setForm({ ...form, assessmentType })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PRE_TRAINING">PRE_TRAINING</SelectItem>
                <SelectItem value="MODULE">MODULE</SelectItem>
                <SelectItem value="ASSIGNMENT">ASSIGNMENT</SelectItem>
                <SelectItem value="POST_TRAINING">POST_TRAINING</SelectItem>
              </SelectContent>
            </Select>
            <Label>Mode</Label>
            <Select value={form.examMode} onValueChange={(examMode) => setForm({ ...form, examMode })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PRACTICE">Practice — no strict timer</SelectItem>
                <SelectItem value="EXAM">Exam — countdown and a focused page</SelectItem>
              </SelectContent>
            </Select>
            <Label>Duration in minutes</Label><Input value={form.timeLimitMinutes} onChange={(event) => setForm({ ...form, timeLimitMinutes: event.target.value })} />
            <Label>Max marks</Label><Input value={form.maxMarks} onChange={(event) => setForm({ ...form, maxMarks: event.target.value })} />
            <Label>Pass mark</Label><Input value={form.passMarks} placeholder="Optional" onChange={(event) => setForm({ ...form, passMarks: event.target.value })} />
            <Label>Attempts allowed</Label><Input value={form.maxAttempts} onChange={(event) => setForm({ ...form, maxAttempts: event.target.value })} />
            <Label>Question order</Label>
            <Select value={form.navigation} onValueChange={(navigation) => setForm({ ...form, navigation })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="FREE">Students can move between questions</SelectItem>
                <SelectItem value="SEQUENTIAL">In order, and cannot go back</SelectItem>
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.shuffleQuestions} onChange={(event) => setForm({ ...form, shuffleQuestions: event.target.checked })} /> Shuffle question order for each student</label>
            <Label>When the score is released</Label>
            <Select value={form.scoreReveal} onValueChange={(scoreReveal) => setForm({ ...form, scoreReveal })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="IMMEDIATE">Right after they submit</SelectItem>
                <SelectItem value="AFTER_5_MINUTES">5 minutes after they submit</SelectItem>
                <SelectItem value="CUSTOM">A custom wait after they submit</SelectItem>
                <SelectItem value="MANUAL">After you finish grading</SelectItem>
              </SelectContent>
            </Select>
            {form.scoreReveal === 'CUSTOM' && <Input value={form.scoreRevealMinutes} onChange={(event) => setForm({ ...form, scoreRevealMinutes: event.target.value })} />}
            {form.examMode === 'EXAM' && (
              <>
                <Label>If the student leaves the page</Label>
                <Select value={form.focusPolicy} onValueChange={(focusPolicy) => setForm({ ...form, focusPolicy })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OFF">Do not monitor</SelectItem>
                    <SelectItem value="WARN">Warn them</SelectItem>
                    <SelectItem value="FLAG">Warn, then flag the attempt</SelectItem>
                    <SelectItem value="AUTOSUBMIT">Warn, then submit after the limit</SelectItem>
                  </SelectContent>
                </Select>
                <Label>Focus changes before the limit</Label>
                <Input value={form.focusLimit} onChange={(event) => setForm({ ...form, focusLimit: event.target.value })} />
              </>
            )}
              </>
            )}
            {builderStep === 2 && (
              <>
                {form.questions.map((question, questionIndex) => {
                  const filled = question.choices.map((choice) => choice.trim()).filter(Boolean);
                  const patch = (next: Partial<DraftQuestion>) => setForm({ ...form, questions: form.questions.map((item) => item.key === question.key ? { ...item, ...next } : item) });
                  return (
                    <div key={question.key} className="grid gap-2 rounded-md border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Label>Question {questionIndex + 1}</Label>
                        {form.questions.length > 1 && <Button type="button" size="sm" variant="outline" onClick={() => setForm({ ...form, questions: form.questions.filter((item) => item.key !== question.key) })}>Remove</Button>}
                      </div>
                      <Select value={question.type} onValueChange={(type) => patch({ type, correct: type === 'TRUE_FALSE' ? 'True' : question.correct })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MCQ">Single choice</SelectItem>
                          <SelectItem value="MULTI">Multiple select</SelectItem>
                          <SelectItem value="TRUE_FALSE">True or false</SelectItem>
                          <SelectItem value="SHORT_ANSWER">Short answer</SelectItem>
                          <SelectItem value="PARAGRAPH">Long answer</SelectItem>
                          <SelectItem value="FILE">File upload</SelectItem>
                          <SelectItem value="SPEAK">Spoken answer</SelectItem>
                          <SelectItem value="IMAGE">Image</SelectItem>
                          <SelectItem value="LISTEN">Listening</SelectItem>
                        </SelectContent>
                      </Select>
                      <Textarea value={question.text} placeholder="Question prompt" onChange={(event) => patch({ text: event.target.value })} />
                      <div className="space-y-2">
                        <Label>Question image</Label>
                        <p className="text-xs text-muted-foreground">Optional for every question type. Students see the picture above the answer choices.</p>
                        <Input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(event) => patch({ image: event.target.files?.[0] ?? null })} />
                        {question.image && (
                          <div className="space-y-2">
                            <p className="break-words text-xs text-muted-foreground">{question.image.name}</p>
                            <QuestionImagePreview file={question.image} />
                          </div>
                        )}
                      </div>
                      {question.type === 'LISTEN' && (
                        <div className="space-y-2">
                          <Label>Listening clip</Label>
                          <p className="text-xs text-muted-foreground">Students hear this clip, then write their answer. MP3, WAV, M4A, OGG, or WEBM.</p>
                          <Input type="file" accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm,.mp3,.wav,.m4a,.ogg,.webm" onChange={(event) => patch({ audio: event.target.files?.[0] ?? null })} />
                          {question.audio && <p className="break-words text-xs text-muted-foreground">{question.audio.name}</p>}
                        </div>
                      )}
                      <Label>Marks</Label>
                      <Input value={question.marks} placeholder="Leave blank to share what is left of the total" onChange={(event) => patch({ marks: event.target.value })} />
                      {question.marks.trim() !== '' && Number(question.marks) > Number(form.maxMarks) && <p className="text-xs text-brown">This question cannot be worth more than the total of {form.maxMarks}.</p>}
                      {(question.type === 'MCQ' || question.type === 'MULTI') && (
                        <>
                          {question.choices.map((choice, index) => (
                            <Input key={`${question.key}-${index}`} value={choice} placeholder={`Option ${index + 1}`} onChange={(event) => {
                              const choices = [...question.choices];
                              choices[index] = event.target.value;
                              patch({ choices });
                            }} />
                          ))}
                          <Button type="button" size="sm" variant="outline" onClick={() => patch({ choices: [...question.choices, ''] })}>Add option</Button>
                        </>
                      )}
                      {question.type === 'MCQ' && (
                        <Select value={question.correct} onValueChange={(correct) => patch({ correct })}>
                          <SelectTrigger><SelectValue placeholder="Correct option" /></SelectTrigger>
                          <SelectContent>{filled.map((choice) => <SelectItem key={choice} value={choice}>{choice}</SelectItem>)}</SelectContent>
                        </Select>
                      )}
                      {question.type === 'MULTI' && filled.map((choice) => (
                        <label key={choice} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={question.corrects.includes(choice)} onChange={() => patch({ corrects: question.corrects.includes(choice) ? question.corrects.filter((item) => item !== choice) : [...question.corrects, choice] })} />
                          Correct: {choice}
                        </label>
                      ))}
                      {question.type === 'TRUE_FALSE' && (
                        <Select value={question.correct || 'True'} onValueChange={(correct) => patch({ correct })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="True">True</SelectItem>
                            <SelectItem value="False">False</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
                <Button type="button" variant="outline" onClick={() => setForm({ ...form, questions: [...form.questions, blankQuestion()] })}>Add question</Button>
                <div className="space-y-2 rounded-md border p-3">
                  <Label>Bring in a prepared quiz</Label>
                  <p className="text-sm text-muted-foreground">Upload a .txt file, or paste the quiz below. Start each question with a heading such as QUESTION 1 · MCQ, SHORT ANSWER, TRUE OR FALSE, SPOKEN ANSWER, FILL IN THE BLANK, LONG ANSWER, or SCENARIO-BASED. Put the question on the next line, options on A) B) C) D) lines, and finish with Answer: or Suggested Answer:. Save a Word or PDF quiz as .txt first. A listening question still needs its clip on the card.</p>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{`QUESTION 1 · MCQ

1. What is a volcano?

A) A large underground lake
B) An opening in Earth's crust through which magma escapes
C) A type of mountain formed by glaciers
D) A deep ocean trench

Answer: B) An opening in Earth's crust through which magma escapes.`}</pre>
                  <p className="text-xs text-muted-foreground">The heading sets the type. The numbered line is the question. Options stay on A) B) C) D) lines, and the answer can continue on the following lines. Answer: A, C marks more than one option. Add Marks: 2 on its own line when a question has its own mark. A numbered quiz without headings still works. A CSV sheet also works when the first row is type, prompt, marks, option 1, option 2, option 3, option 4, correct answer.</p>
                  <Button type="button" variant="outline" onClick={() => {
                    const blob = new Blob([QUIZ_SAMPLE], { type: 'text/plain' });
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = 'quiz-sample.txt';
                    link.click();
                    URL.revokeObjectURL(link.href);
                  }}>Download a sample .txt</Button>
                  <Textarea rows={6} placeholder="Paste the quiz here" value={sheetText} onChange={(event) => setSheetText(event.target.value)} />
                  <Input type="file" accept=".txt,.csv,.md,text/plain,text/csv" onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    const name = file.name.toLowerCase();
                    if (!name.endsWith('.txt') && !name.endsWith('.csv') && !name.endsWith('.md')) {
                      setError('Save the quiz as a .txt file, then upload that file. A Word or PDF file is not read.');
                      return;
                    }
                    const imported = questionsFromSheet(await file.text());
                    if (imported.length === 0) {
                      setError('No questions were found. Start each one with QUESTION 1 · MCQ, then the question, the A) B) C) D) lines, and Answer:.');
                      return;
                    }
                    setError('');
                    setNotice(importSummary(imported));
                    setForm({ ...form, questions: [...form.questions.filter((question) => question.text.trim() || question.audio), ...imported] });
                  }} />
                  <Button type="button" variant="outline" onClick={() => {
                    const imported = questionsFromSheet(sheetText);
                    if (imported.length === 0) {
                      setError('No questions were found. Start each one with QUESTION 1 · MCQ, then the question, the A) B) C) D) lines, and Answer:.');
                      return;
                    }
                    setError('');
                    setNotice(importSummary(imported));
                    setSheetText('');
                    setForm({ ...form, questions: [...form.questions.filter((question) => question.text.trim() || question.audio), ...imported] });
                  }}>Add these questions</Button>
                </div>
                {questionMarkProblem(form.questions, form.maxMarks) && <p className="text-sm text-brown">{questionMarkProblem(form.questions, form.maxMarks)}</p>}
              </>
            )}
            {builderStep === 3 && (
              <div className="space-y-4">
                <section className="space-y-2 rounded-md border p-4">
                  <h3 className="break-words text-base font-semibold">{form.title || 'Untitled assessment'}</h3>
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{form.instructions || 'No extra instructions.'}</p>
                </section>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border p-3">
                    <dt className="text-xs text-muted-foreground">Programme</dt>
                    <dd className="break-words text-sm font-medium">{programmes.find((programme) => programme.id === form.programmeId)?.name || 'Not chosen'}</dd>
                  </div>
                  <div className="rounded-md border p-3">
                    <dt className="text-xs text-muted-foreground">Who takes it</dt>
                    <dd className="break-words text-sm font-medium">{form.audience === 'ALL' ? 'Every student in the scheduled batches' : `${form.studentIds.length} chosen students`}</dd>
                  </div>
                  <div className="rounded-md border p-3">
                    <dt className="text-xs text-muted-foreground">Exam setup</dt>
                    <dd className="text-sm font-medium">{form.examMode === 'EXAM' ? 'Exam' : 'Practice'} · {form.timeLimitMinutes || 'No'} minutes · {form.maxMarks} marks · {form.maxAttempts || 1} {Number(form.maxAttempts) === 1 ? 'attempt' : 'attempts'}</dd>
                  </div>
                  <div className="rounded-md border p-3">
                    <dt className="text-xs text-muted-foreground">Moving between questions</dt>
                    <dd className="text-sm font-medium">{form.navigation === 'SEQUENTIAL' ? 'In order, and cannot go back' : 'Students can move between questions'}{form.shuffleQuestions ? '. Questions are shuffled.' : ''}</dd>
                  </div>
                </dl>
                <div className="space-y-2">
                  {form.questions.map((question, index) => (
                    <article key={question.key} className="space-y-2 rounded-md border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">Question {index + 1}</p>
                        <p className="text-xs text-muted-foreground">{questionKindLabel(question.type)} · {question.marks || 'shared'} marks</p>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm">{question.text || 'Untitled'}</p>
                      {question.choices.filter((choice) => choice.trim()).length > 0 && (
                        <ul className="space-y-1 text-sm">
                          {question.choices.filter((choice) => choice.trim()).map((choice) => (
                            <li key={choice} className={choice === question.correct || question.corrects.includes(choice) ? 'font-medium' : ''}>{choice}</li>
                          ))}
                        </ul>
                      )}
                      {question.type !== 'MCQ' && question.type !== 'MULTI' && question.type !== 'TRUE_FALSE' && question.correct && (
                        <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">Model answer: {question.correct}</p>
                      )}
                      {question.image && <QuestionImagePreview file={question.image} />}
                      {question.audio && <p className="break-words text-xs text-muted-foreground">Listening clip: {question.audio.name}</p>}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0">
            {builderStep > 1 && <Button type="button" variant="outline" onClick={() => setBuilderStep(builderStep - 1)}>Back</Button>}
            {builderStep < 3 && <Button type="button" onClick={() => setBuilderStep(builderStep + 1)} disabled={(builderStep === 1 && (!form.title || !form.programmeId || (form.audience === 'GROUP' && form.studentIds.length === 0))) || (builderStep === 2 && Boolean(questionMarkProblem(form.questions, form.maxMarks)))}>Next</Button>}
            {builderStep === 3 && <Button onClick={create} disabled={Boolean(questionMarkProblem(form.questions, form.maxMarks)) || form.questions.some((question) => (question.type !== 'LISTEN' && !question.text.trim()) || question.type === 'IMAGE' && !question.image || question.type === 'LISTEN' && !question.audio || ((question.type === 'MCQ' || question.type === 'MULTI') && question.choices.filter((choice) => choice.trim()).length < 2) || (question.type === 'MCQ' && !question.correct) || (question.type === 'MULTI' && question.corrects.length === 0))}>Publish</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(current)} onOpenChange={(value) => {
        if (value) return;
        const attempt = attempts.find((item) => item.id === reviewId);
        if (attempt && attemptIsDirty(attempt) && !window.confirm('You have unsaved marks on this student. Close without saving?')) return;
        setCurrent(null);
      }}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current?.title}</DialogTitle>
            <p className="text-sm text-muted-foreground">{current?.audienceLabel || 'Scheduled batches'} · Set by {current?.createdByName || 'a trainer'}</p>
          </DialogHeader>
          {(() => {
            const statusOf = (attempt: SubmittedAttempt) => (attempt.status || '').toUpperCase();
            const waiting = attempts.filter((attempt) => statusOf(attempt) === 'SUBMITTED' || statusOf(attempt) === 'AUTO_SUBMITTED');
            const live = attempts.filter((attempt) => statusOf(attempt) === 'IN_PROGRESS');
            const graded = attempts.filter((attempt) => statusOf(attempt) === 'EVALUATED');
            const submitted = [...waiting, ...graded];
            const source = reviewBucket === 'WAITING' ? waiting : reviewBucket === 'LIVE' ? live : reviewBucket === 'GRADED' ? graded : submitted;
            const shown = source.filter((attempt) => (attempt.studentName || '').toLowerCase().includes(reviewQuery.trim().toLowerCase()))
              .slice()
              .sort((left, right) => (left.completedAt || '').localeCompare(right.completedAt || '') || (left.studentName || '').localeCompare(right.studentName || ''));
            const selected = shown.find((attempt) => attempt.id === reviewId) || shown[0];
            const selectedIndex = selected ? shown.findIndex((attempt) => attempt.id === selected.id) : -1;
            const grade = selected ? (grades[selected.id] ?? { score: '', comments: '' }) : { score: '', comments: '' };
            const buckets: { key: ReviewBucket; label: string }[] = [
              { key: 'WAITING', label: `Needs review ${waiting.length}` },
              { key: 'GRADED', label: `Graded ${graded.length}` },
              { key: 'SUBMITTED', label: `All submitted ${submitted.length}` },
            ];
            if (live.length > 0) buckets.push({ key: 'LIVE', label: `In exam ${live.length}` });
            const chooseBucket = (key: ReviewBucket) => {
              const pool = key === 'WAITING' ? waiting : key === 'LIVE' ? live : key === 'GRADED' ? graded : submitted;
              const nextId = pool[0]?.id || '';
              if (selected && nextId !== selected.id && attemptIsDirty(selected) && !window.confirm('You have unsaved marks on this student. Leave without saving?')) return;
              setReviewBucket(key);
              setReviewId(nextId);
            };
            return (
              <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
                <div className="space-y-2">
                  <p className="text-sm tabular-nums text-muted-foreground">{waiting.length} awaiting a mark · {graded.length} graded · {live.length} in the exam</p>
                  <div className="flex flex-wrap gap-1" role="group" aria-label="Submission groups">
                    {buckets.map((bucket) => (
                      <Button key={bucket.key} size="sm" className="min-h-10" variant={reviewBucket === bucket.key ? 'default' : 'outline'} aria-pressed={reviewBucket === bucket.key} onClick={() => chooseBucket(bucket.key)}>{bucket.label}</Button>
                    ))}
                  </div>
                  <Input value={reviewQuery} placeholder="Find a student" aria-label="Find a student" onChange={(event) => setReviewQuery(event.target.value)} />
                  <div className="max-h-80 space-y-1 overflow-y-auto">
                    <div className="hidden grid-cols-[1fr_auto_auto] gap-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
                      <span>Student</span><span>Submitted</span><span>Action</span>
                    </div>
                    {shown.length === 0 && <p className="text-sm text-muted-foreground">No student in this group.</p>}
                    {shown.map((attempt) => {
                      const canGrade = attempt.status === 'SUBMITTED' || attempt.status === 'AUTO_SUBMITTED';
                      return (
                        <button key={attempt.id} type="button" aria-pressed={selected?.id === attempt.id} aria-label={`${canGrade ? 'Grade' : 'View'} ${attempt.studentName}`} className={`grid w-full gap-1 rounded border px-2 py-2 text-left text-sm sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-2 ${selected?.id === attempt.id ? 'border-primary bg-muted' : 'hover:border-primary/40'}`} onClick={() => selectReview(attempt.id)}>
                          <span>
                            <span className="block font-medium">{attempt.studentName}</span>
                            <span className="text-xs tabular-nums text-muted-foreground">{attempt.totalScore != null ? `${attempt.totalScore}${attempt.maxMarks != null ? ` / ${attempt.maxMarks}` : ''}` : 'No score yet'}{attempt.flagged ? ' · Flagged' : ''}</span>
                          </span>
                          <span className="text-xs text-muted-foreground">{attempt.completedAt ? formatWhen(attempt.completedAt) : attempt.status === 'IN_PROGRESS' ? 'Still in exam' : 'Not submitted'}</span>
                          <span className="text-xs font-semibold text-primary">{canGrade ? 'Grade' : 'View'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-3">
                  {!selected && <p className="text-sm text-muted-foreground">No student selected.</p>}
                  {selected && (
                    <>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm font-medium">{selected.studentName} · {selected.status === 'EVALUATED' ? 'Graded' : selected.status === 'IN_PROGRESS' ? 'In exam' : 'Needs review'}{selected.totalScore != null ? ` · ${selected.totalScore}${selected.maxMarks != null ? ` / ${selected.maxMarks}` : ''}` : ''}{selected.flagged ? ' · Flagged' : ''}</p>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="min-h-10" disabled={selectedIndex <= 0} onClick={() => selectReview(shown[selectedIndex - 1].id)}>Previous</Button>
                          <Button size="sm" variant="outline" className="min-h-10" disabled={selectedIndex < 0 || selectedIndex >= shown.length - 1} onClick={() => selectReview(shown[selectedIndex + 1].id)}>Next</Button>
                        </div>
                      </div>
                      {(selected.answers ?? []).length === 0 && <p className="text-sm text-muted-foreground">This student has not saved an answer yet.</p>}
                      {(selected.answers ?? []).map((answer, index) => {
                        const objective = answer.questionType === 'MCQ' || answer.questionType === 'MULTI' || answer.questionType === 'TRUE_FALSE';
                        const entered = markFor(selected, answer);
                        return (
                          <div key={`${selected.id}-${answer.questionId || index}`} className="space-y-2 rounded border p-3 text-sm">
                            <p className="font-medium">{index + 1}. {answer.questionText}</p>
                            {answer.hasImage && answer.questionId && <RemoteImage url={`/assessments/questions/${answer.questionId}/image`} alt={answer.questionText} />}
                            {answer.hasAudio && answer.questionId && <RemoteAudio url={`/assessments/questions/${answer.questionId}/audio`} />}
                            <p className="text-xs text-muted-foreground">{answer.questionType || 'Answer'}{answer.marks != null ? ` • out of ${answer.marks}` : ''}</p>
                            <p>Submitted: {readable(answer.answerText) || 'No answer'}</p>
                            {objective && <p>Correct: {readable(answer.correctAnswer) || '—'}</p>}
                            {!objective && answer.correctAnswer && <p className="whitespace-pre-wrap break-words">Model answer: {answer.correctAnswer}</p>}
                            {answer.fileName && answer.answerId && isAudioFile(answer.fileName) && <RemoteAudio url={`/assessments/answers/${answer.answerId}/file`} />}
                            {answer.fileName && answer.answerId && !isAudioFile(answer.fileName) && (
                              <Button size="sm" variant="outline" onClick={() => apiDownload(`/assessments/answers/${answer.answerId}/file`, answer.fileName || 'answer')}>Download {answer.fileName}</Button>
                            )}
                            {(selected.status === 'SUBMITTED' || selected.status === 'AUTO_SUBMITTED') && (
                              <div className="grid gap-1">
                                <Label>Mark for this question{answer.marks != null ? ` (0 to ${answer.marks})` : ''}</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={answer.marks}
                                  step="0.5"
                                  value={entered}
                                  aria-label={`Mark for question ${index + 1}${answer.marks != null ? `, maximum ${answer.marks}` : ''}`}
                                  onChange={(event) => {
                                    if (!answer.questionId) return;
                                    setQuestionMarks((currentMarks) => ({
                                      ...currentMarks,
                                      [selected.id]: { ...(currentMarks[selected.id] || {}), [answer.questionId as string]: event.target.value },
                                    }));
                                  }}
                                />
                                {entered.trim() !== '' && (Number.isNaN(Number(entered)) || Number(entered) < 0 || (answer.marks != null && Number(entered) > answer.marks)) && (
                                  <p className="text-xs text-brown">Enter a mark from 0 to {answer.marks ?? 'the question maximum'}.</p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {selected.status === 'IN_PROGRESS' ? (
                        <p className="text-sm text-muted-foreground">This student is still in the exam. The grade opens after they submit.</p>
                      ) : selected.status === 'EVALUATED' ? (
                        <p className="text-sm text-muted-foreground">This assessment is already graded{selected.totalScore != null ? ` (${selected.totalScore}${selected.maxMarks != null ? ` / ${selected.maxMarks}` : ''})` : ''}. The grade is final and cannot be changed.</p>
                      ) : (
                        <div className="grid gap-2">
                          <p className="text-sm font-medium">Total {((selected.answers ?? []).reduce((sum, answer) => {
                            const raw = markFor(selected, answer);
                            const value = raw.trim() === '' ? 0 : Number(raw);
                            return sum + (Number.isNaN(value) ? 0 : value);
                          }, 0))}{selected.maxMarks != null ? ` / ${selected.maxMarks}` : ''}</p>
                          <Label>Comment for the student</Label>
                          <Input value={grade.comments} onChange={(event) => setGrades({ ...grades, [selected.id]: { ...grade, comments: event.target.value } })} />
                          <Button
                            size="sm"
                            disabled={(() => {
                              const answers = selected.answers ?? [];
                              if (answers.length === 0) return true;
                              let total = 0;
                              for (const answer of answers) {
                                const raw = markFor(selected, answer);
                                if (raw.trim() === '' || Number.isNaN(Number(raw))) return true;
                                if (answer.marks != null && Number(raw) > answer.marks) return true;
                                total += Number(raw);
                              }
                              return selected.maxMarks != null && total > selected.maxMarks;
                            })()}
                            onClick={() => gradeAttempt(selected)}
                          >Save grade</Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};
