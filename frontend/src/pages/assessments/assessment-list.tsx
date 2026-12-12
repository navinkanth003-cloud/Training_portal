import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/shared/status-badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus } from 'lucide-react';
import { apiDownload, apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { StudentAssessments } from './student-assessments';
import { Textarea } from '@/components/ui/textarea';
import { isAudioFile, RemoteAudio } from '@/components/shared/voice-recorder';

interface Criterion { id: string; criterionName: string; maxMarks: number; description?: string; }
interface Question { id: string; questionText: string; questionType: string; options?: string; }
interface Template { id: string; title: string; assessmentType: string; maxMarks: number; timeLimitMinutes?: number; status: string; targetStudentName?: string; createdByName?: string; criteria?: Criterion[]; questions?: Question[]; hasPromptAudio?: boolean; scoreReveal?: string; scoreRevealMinutes?: number; audienceLabel?: string; examMode?: string; instructions?: string; navigation?: string; focusPolicy?: string; maxAttempts?: number; passMarks?: number; waitingToGrade?: number; inProgressCount?: number; gradedCount?: number; createdAt?: string; }
interface Programme { id: string; name: string; }
interface Student { id: string; fullName: string; registerNumber: string; batchName?: string; }
interface AttemptAnswer { answerId?: string; questionId?: string; questionText: string; answerText?: string; fileName?: string; questionType?: string; marks?: number; marksAwarded?: number; correctAnswer?: string; }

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
interface DraftQuestion { key: string; type: string; text: string; choices: string[]; correct: string; corrects: string[]; marks: string; }

function blankQuestion(type = 'MCQ'): DraftQuestion {
  return { key: `${Date.now()}-${Math.random()}`, type, text: '', choices: ['', '', '', ''], correct: '', corrects: [], marks: '' };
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
  const [attempts, setAttempts] = useState<SubmittedAttempt[]>([]);
  const [reviewBucket, setReviewBucket] = useState<'WAITING' | 'LIVE' | 'GRADED'>('WAITING');
  const [reviewQuery, setReviewQuery] = useState('');
  const [reviewId, setReviewId] = useState('');
  const [grades, setGrades] = useState<Record<string, { score: string; comments: string }>>({});
  const [questionMarks, setQuestionMarks] = useState<Record<string, Record<string, string>>>({});

  const load = async () => {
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
    }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      const questions = form.questions.map((question) => ({
        questionText: question.text,
        questionType: question.type,
        options: question.type === 'MCQ' || question.type === 'MULTI' ? question.choices.map((choice) => choice.trim()).filter(Boolean).join('\n') : undefined,
        correctAnswer: question.type === 'MULTI' ? JSON.stringify(question.corrects) : question.type === 'MCQ' || question.type === 'TRUE_FALSE' ? question.correct : undefined,
        marks: question.marks ? Number(question.marks) : undefined,
        scoring: question.type === 'MULTI' ? 'PARTIAL' : 'ALL_OR_NOTHING',
      }));
      await apiSend('post', '/assessments/templates', {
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

  const openTemplate = async (id: string) => {
    try {
      const [detail, submitted] = await Promise.all([
        apiGet<Template>(`/assessments/templates/${id}`),
        apiGet<SubmittedAttempt[]>(`/assessments/templates/${id}/attempts`),
      ]);
      setCurrent(detail);
      const nextAttempts = submitted ?? [];
      setAttempts(nextAttempts);
      const firstWaiting = nextAttempts.find((attempt) => attempt.status === 'SUBMITTED' || attempt.status === 'AUTO_SUBMITTED');
      setReviewId(firstWaiting?.id || nextAttempts[0]?.id || '');
      setReviewBucket(firstWaiting ? 'WAITING' : 'GRADED');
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
    } catch (err) {
      setError(getErrorMessage(err));
    }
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
      <PageHeader title="Assessments" description={seesEveryTrainer ? 'Every assessment set by the trainers you can access, with the trainer who created it. Open one to see who submitted and to save a grade.' : 'Set one assessment for every student, or a separate one for a student who needs more practice. You can score only students in the batches you teach.'}>
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> New template</Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No assessment template yet.</p>}
      {rows.length > 0 && [
        { title: 'Needs grading', hint: 'Students have submitted and a grade is still open.', items: rows.filter((template) => (template.waitingToGrade || 0) > 0) },
        { title: 'In progress', hint: 'Students have started and have not submitted yet.', items: rows.filter((template) => !(template.waitingToGrade) && (template.inProgressCount || 0) > 0) },
        { title: 'Graded and earlier', hint: 'Finished papers stay here, separate from new submissions.', items: rows.filter((template) => !(template.waitingToGrade) && !(template.inProgressCount)) },
      ].map((group) => (
        <section key={group.title} className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold">{group.title}</h2>
            <p className="text-xs text-muted-foreground">{group.hint}</p>
          </div>
          {group.items.length === 0 && <p className="text-sm text-muted-foreground">Nothing in this group.</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {group.items.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2"><CardTitle className="text-base">{template.title}</CardTitle><StatusBadge status={template.status} /></div>
                  <CardDescription>{template.examMode === 'EXAM' ? 'Exam' : 'Practice'} • {template.assessmentType} • {template.maxMarks} marks • {template.audienceLabel || 'Scheduled batches'} • {template.createdByName || 'a trainer'}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">{template.waitingToGrade || 0} to grade • {template.inProgressCount || 0} in the exam • {template.gradedCount || 0} graded</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => openTemplate(template.id)}>Review and grade</Button>
                    <Button size="sm" variant="destructive" onClick={() => removeTemplate(template)}>Delete</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New assessment template</DialogTitle></DialogHeader>
          <div className="grid gap-3">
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
                {students.length === 0 && <p className="text-sm text-muted-foreground">No students are on your timetable yet. An admin needs to schedule you on a batch first.</p>}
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
                    <p className="text-sm text-muted-foreground">{form.studentIds.length} students selected. You can open another batch and add more.</p>
                  </>
                )}
              </div>
            )}
            <p className="text-xs font-medium text-muted-foreground">Step {builderStep} of 3 • {builderStep === 1 ? 'Details' : builderStep === 2 ? 'Questions' : 'Review'}</p>
            {builderStep === 1 && (
              <>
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
                <SelectItem value="SEQUENTIAL">Students go in order and cannot go back</SelectItem>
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
                <p className="text-xs text-muted-foreground">A focus change is not called cheating. The student sees the same rule before they start.</p>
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
                        </SelectContent>
                      </Select>
                      <Textarea value={question.text} placeholder="Question prompt" onChange={(event) => patch({ text: event.target.value })} />
                      <Label>Marks</Label>
                      <Input value={question.marks} placeholder="Leave blank to share the total" onChange={(event) => patch({ marks: event.target.value })} />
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
                      {question.type === 'SPEAK' && <p className="text-xs text-muted-foreground">The student records or uploads audio from their own login.</p>}
                    </div>
                  );
                })}
                <Button type="button" variant="outline" onClick={() => setForm({ ...form, questions: [...form.questions, blankQuestion()] })}>Add question</Button>
              </>
            )}
            {builderStep === 3 && (
              <div className="grid gap-2 text-sm">
                <p className="font-medium">{form.title}</p>
                <p>{form.instructions || 'No extra instructions.'}</p>
                <p>{form.examMode === 'EXAM' ? 'Exam' : 'Practice'} • {form.timeLimitMinutes || 'No'} minutes • {form.maxMarks} marks • {form.maxAttempts} attempt(s)</p>
                <p>{form.navigation === 'SEQUENTIAL' ? 'Sequential navigation' : 'Free navigation'}{form.shuffleQuestions ? ' • questions shuffled' : ''}</p>
                {form.questions.map((question, index) => <p key={question.key}>{index + 1}. {question.type} • {question.text || 'Untitled'} • {question.marks || 'shared'} marks</p>)}
              </div>
            )}
          </div>
          <DialogFooter>
            {builderStep > 1 && <Button type="button" variant="outline" onClick={() => setBuilderStep(builderStep - 1)}>Back</Button>}
            {builderStep < 3 && <Button type="button" onClick={() => setBuilderStep(builderStep + 1)} disabled={builderStep === 1 && (!form.title || !form.programmeId || (form.audience === 'GROUP' && form.studentIds.length === 0))}>Next</Button>}
            {builderStep === 3 && <Button onClick={create} disabled={form.questions.some((question) => !question.text.trim() || ((question.type === 'MCQ' || question.type === 'MULTI') && question.choices.filter((choice) => choice.trim()).length < 2) || (question.type === 'MCQ' && !question.correct) || (question.type === 'MULTI' && question.corrects.length === 0))}>Publish</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(current)} onOpenChange={(value) => !value && setCurrent(null)}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>{current?.title}</DialogTitle></DialogHeader>
          {(() => {
            const waiting = attempts.filter((attempt) => attempt.status === 'SUBMITTED' || attempt.status === 'AUTO_SUBMITTED');
            const live = attempts.filter((attempt) => attempt.status === 'IN_PROGRESS');
            const graded = attempts.filter((attempt) => attempt.status === 'EVALUATED');
            const source = reviewBucket === 'WAITING' ? waiting : reviewBucket === 'LIVE' ? live : graded;
            const shown = source.filter((attempt) => (attempt.studentName || '').toLowerCase().includes(reviewQuery.trim().toLowerCase()));
            const selected = shown.find((attempt) => attempt.id === reviewId) || shown[0];
            const selectedIndex = selected ? shown.findIndex((attempt) => attempt.id === selected.id) : -1;
            const grade = selected ? (grades[selected.id] ?? { score: '', comments: '' }) : { score: '', comments: '' };
            return (
              <div className="grid gap-4 md:grid-cols-[220px_1fr]">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {([['WAITING', `To grade ${waiting.length}`], ['LIVE', `In exam ${live.length}`], ['GRADED', `Graded ${graded.length}`]] as const).map(([key, label]) => (
                      <Button key={key} size="sm" variant={reviewBucket === key ? 'default' : 'outline'} onClick={() => { setReviewBucket(key); setReviewId(''); }}>{label}</Button>
                    ))}
                  </div>
                  <Input value={reviewQuery} placeholder="Find a student" onChange={(event) => setReviewQuery(event.target.value)} />
                  <div className="max-h-80 space-y-1 overflow-y-auto">
                    {shown.length === 0 && <p className="text-sm text-muted-foreground">No student in this group.</p>}
                    {shown.map((attempt) => (
                      <button key={attempt.id} type="button" className={`block w-full rounded border px-2 py-2 text-left text-sm ${selected?.id === attempt.id ? 'border-primary bg-muted' : ''}`} onClick={() => setReviewId(attempt.id)}>
                        <span className="block font-medium">{attempt.studentName}</span>
                        <span className="text-xs text-muted-foreground">{attempt.status}{attempt.totalScore != null ? ` • ${attempt.totalScore}` : ''}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  {!selected && <p className="text-sm text-muted-foreground">Pick a student to read their answers and grade the written work.</p>}
                  {selected && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium">{selected.studentName} • {selected.status}{selected.totalScore != null ? ` • ${selected.totalScore}${selected.maxMarks != null ? ` / ${selected.maxMarks}` : ''}` : ''}{selected.flagged ? ' • Flagged' : ''}</p>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" disabled={selectedIndex <= 0} onClick={() => setReviewId(shown[selectedIndex - 1].id)}>Previous</Button>
                          <Button size="sm" variant="outline" disabled={selectedIndex < 0 || selectedIndex >= shown.length - 1} onClick={() => setReviewId(shown[selectedIndex + 1].id)}>Next</Button>
                        </div>
                      </div>
                      {(selected.answers ?? []).length === 0 && <p className="text-sm text-muted-foreground">This student has not saved an answer yet.</p>}
                      {(selected.answers ?? []).map((answer, index) => {
                        const objective = answer.questionType === 'MCQ' || answer.questionType === 'MULTI' || answer.questionType === 'TRUE_FALSE';
                        const entered = markFor(selected, answer);
                        return (
                          <div key={`${selected.id}-${answer.questionId || index}`} className="space-y-2 rounded border p-3 text-sm">
                            <p className="font-medium">{index + 1}. {answer.questionText}</p>
                            <p className="text-xs text-muted-foreground">{answer.questionType || 'Answer'}{answer.marks != null ? ` • out of ${answer.marks}` : ''}</p>
                            <p>Submitted: {readable(answer.answerText) || 'No answer'}</p>
                            {objective && <p>Correct: {readable(answer.correctAnswer) || '—'}</p>}
                            {answer.fileName && answer.answerId && isAudioFile(answer.fileName) && <RemoteAudio url={`/assessments/answers/${answer.answerId}/file`} />}
                            {answer.fileName && answer.answerId && !isAudioFile(answer.fileName) && (
                              <Button size="sm" variant="outline" onClick={() => apiDownload(`/assessments/answers/${answer.answerId}/file`, answer.fileName || 'answer')}>Download {answer.fileName}</Button>
                            )}
                            {(selected.status === 'SUBMITTED' || selected.status === 'AUTO_SUBMITTED') && (
                              <div className="grid gap-1">
                                <Label>Mark for this question</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={answer.marks}
                                  step="0.5"
                                  value={entered}
                                  onChange={(event) => {
                                    if (!answer.questionId) return;
                                    setQuestionMarks((currentMarks) => ({
                                      ...currentMarks,
                                      [selected.id]: { ...(currentMarks[selected.id] || {}), [answer.questionId as string]: event.target.value },
                                    }));
                                  }}
                                />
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
