import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { RemoteImage, VoiceRecorder } from '@/components/shared/voice-recorder';
import { apiClient } from '@/lib/axios';
import { apiSend, getErrorMessage } from '@/lib/api';

export function enterExamFullscreen(target?: HTMLElement | null) {
  const node = target ?? document.documentElement;
  const element = node as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  if (document.fullscreenElement) return;
  const request = element.requestFullscreen?.bind(element) ?? element.webkitRequestFullscreen?.bind(element);
  if (request) void request().catch(() => undefined);
}

export interface PaperQuestion {
  id: string;
  questionText: string;
  questionType: string;
  options?: string[];
  marks?: number;
  savedAnswer?: string | null;
  fileName?: string | null;
  markedForReview?: boolean;
  hasImage?: boolean;
  imageData?: string | null;
  hasAudio?: boolean;
  audioData?: string | null;
}

export interface ExamPaper {
  attempt: {
    id: string;
    templateTitle?: string;
    deadlineAt?: string | null;
    focusCount?: number;
    status: string;
    totalScore?: number | null;
    scoreVisible?: boolean;
    passed?: boolean | null;
    attemptNumber?: number;
    autoSubmitReason?: string | null;
    answeredCount?: number;
    questionCount?: number;
    completedAt?: string | null;
  };
  instructions?: string;
  examMode: string;
  navigation: string;
  focusPolicy: string;
  focusLimit?: number | null;
  timeLimitMinutes?: number | null;
  maxMarks?: number;
  passMarks?: number | null;
  teacherName?: string | null;
  questions: PaperQuestion[];
}

function remainingLabel(deadline?: string | null): string {
  if (!deadline) return 'No time limit';
  const left = new Date(deadline).getTime() - Date.now();
  if (left <= 0) return '00:00';
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function answered(question: PaperQuestion, draft: string): boolean {
  if (question.fileName) return true;
  const value = draft.trim();
  if (!value) return false;
  if (question.questionType === 'MULTI') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }
  return true;
}

export const ExamRoom: React.FC<{ paper: ExamPaper; onClose: (message: string) => void }> = ({ paper, onClose }) => {
  const [questions, setQuestions] = useState(paper.questions);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>(() => Object.fromEntries(paper.questions.map((question) => [question.id, question.savedAnswer || ''])));
  const [review, setReview] = useState<Record<string, boolean>>(() => Object.fromEntries(paper.questions.map((question) => [question.id, Boolean(question.markedForReview)])));
  const [visited, setVisited] = useState<Record<string, boolean>>(() => ({ [paper.questions[0]?.id]: true }));
  const [saveState, setSaveState] = useState('Saved');
  const [clock, setClock] = useState(remainingLabel(paper.attempt.deadlineAt));
  const [warn, setWarn] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [focusCount, setFocusCount] = useState(paper.attempt.focusCount || 0);
  const [busy, setBusy] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const roomRef = useRef<HTMLDivElement>(null);
  const question = questions[index];
  const sequential = paper.navigation === 'SEQUENTIAL';

  useEffect(() => {
    const timer = window.setInterval(() => {
      const label = remainingLabel(paper.attempt.deadlineAt);
      setClock(label);
      if (paper.attempt.deadlineAt && label === '00:00') {
        window.clearInterval(timer);
        void finish('Time is up. Your answers were submitted.');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paper.attempt.deadlineAt]);

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, []);

  useEffect(() => {
    if (paper.examMode !== 'EXAM' || paper.focusPolicy === 'OFF') return;
    const report = async (eventType: string) => {
      try {
        const result = await apiSend<{ focusCount: number; flagged: boolean; submitted: boolean; message: string }>('post', `/assessments/attempts/${paper.attempt.id}/focus`, { eventType });
        setFocusCount(result.focusCount);
        setWarn(result.message);
        if (result.submitted) onClose(result.message);
      } catch (err) {
        setWarn(getErrorMessage(err));
      }
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') void report('HIDDEN');
      else void report('RETURNED');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [paper.attempt.id, paper.examMode, paper.focusPolicy]);

  const counts = useMemo(() => {
    const done = questions.filter((item) => answered(item, drafts[item.id] || '')).length;
    const marked = questions.filter((item) => review[item.id]).length;
    return { done, marked, open: questions.length - done };
  }, [questions, drafts, review]);

  const persist = async (questionId: string, answerText: string, markedForReview?: boolean) => {
    setSaveState('Saving…');
    const localKey = `ptms-exam-${paper.attempt.id}`;
    const pending = { ...drafts, [questionId]: answerText };
    localStorage.setItem(localKey, JSON.stringify(pending));
    try {
      await apiSend('put', `/assessments/attempts/${paper.attempt.id}/answer`, { questionId, answerText, markedForReview });
      localStorage.removeItem(localKey);
      setSaveState('Saved');
    } catch {
      setSaveState('Not saved — retrying');
      window.setTimeout(() => { void persist(questionId, answerText, markedForReview); }, 2000);
    }
  };

  const finish = async (message: string) => {
    if (busy || !question) return;
    setBusy(true);
    setConfirm(false);
    try {
      if (question.questionType !== 'FILE' && question.questionType !== 'SPEAK') {
        await persist(question.id, drafts[question.id] || '');
      }
      const receipt = await apiSend<ExamPaper['attempt']>('post', `/assessments/attempts/${paper.attempt.id}/submit`);
      const when = receipt.completedAt ? receipt.completedAt.replace('T', ' ').slice(0, 16) : 'just now';
      const score = receipt.scoreVisible && receipt.totalScore != null ? ` Score: ${receipt.totalScore}${receipt.passed == null ? '' : receipt.passed ? ' • Passed' : ' • Not passed'}.` : ' A trainer will release the score.';
      onClose(`Submitted successfully at ${when}. Attempt ${receipt.attemptNumber || 1}. Reference ${receipt.id}.${score} ${message}`);
    } catch (err) {
      setWarn(getErrorMessage(err));
      setBusy(false);
    }
  };

  if (!question) return null;
  const choices = question.options || [];
  const selectedMany = (() => {
    try {
      const parsed = JSON.parse(drafts[question.id] || '[]');
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  })();

  return createPortal(
    <div ref={roomRef} className="fixed inset-0 z-[80] flex h-screen w-screen flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <p className="text-sm font-semibold">{paper.attempt.templateTitle || 'Assessment'}</p>
          <p className="text-xs text-muted-foreground">{paper.examMode === 'EXAM' ? 'Exam' : 'Practice'} • {saveState}{focusCount > 0 ? ` • Focus changes: ${focusCount}` : ''}</p>
        </div>
        <p className="text-lg font-semibold tabular-nums" aria-live="polite">{clock}</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => enterExamFullscreen(roomRef.current)}>Full screen</Button>
          <Button type="button" onClick={() => setConfirm(true)}>Submit for review</Button>
        </div>
      </header>
      {warn && <p className="border-y border-brown-border bg-brown-soft px-4 py-2 text-sm text-brown">{warn}</p>}
      <div className="grid min-h-0 flex-1 md:grid-cols-[1fr_220px]">
        <main className="overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-3xl">
          <p className="text-sm text-muted-foreground">Question {index + 1} of {questions.length} • {question.marks ?? 0} marks</p>
          <h2 className="mt-2 text-lg font-semibold">{question.questionText}</h2>
          {(question.imageData || question.hasImage || question.questionType === 'IMAGE') && (
            <div className="mt-4">
              {question.imageData
                ? <img src={question.imageData} alt={question.questionText} className="max-h-80 w-full rounded-md border object-contain" />
                : <RemoteImage url={`/assessments/questions/${question.id}/image`} alt={question.questionText} />}
            </div>
          )}
          <div className="mt-4 grid gap-2">
            {question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE' ? choices.map((choice) => (
              <button key={choice} type="button" className={`rounded-md border px-3 py-3 text-left text-sm ${drafts[question.id] === choice ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted'}`} onClick={() => { setDrafts({ ...drafts, [question.id]: choice }); void persist(question.id, choice); }}>{choice}</button>
            )) : null}
            {question.questionType === 'MULTI' ? choices.map((choice) => {
              const next = selectedMany.includes(choice) ? selectedMany.filter((item) => item !== choice) : [...selectedMany, choice];
              return (
                <button key={choice} type="button" className={`rounded-md border px-3 py-3 text-left text-sm ${selectedMany.includes(choice) ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted'}`} onClick={() => { const value = JSON.stringify(next); setDrafts({ ...drafts, [question.id]: value }); void persist(question.id, value); }}>{selectedMany.includes(choice) ? 'Selected • ' : ''}{choice}</button>
              );
            }) : null}
            {question.questionType === 'LISTEN' && (
              <div className="grid gap-3">
                {question.audioData
                  ? <audio controls src={question.audioData} className="w-full" />
                  : <p className="text-sm text-muted-foreground">The listening clip could not be loaded.</p>}
                <Textarea rows={4} placeholder="Write your answer" value={drafts[question.id] || ''} onChange={(event) => setDrafts({ ...drafts, [question.id]: event.target.value })} onBlur={() => void persist(question.id, drafts[question.id] || '')} />
              </div>
            )}
            {(question.questionType === 'SHORT_ANSWER' || question.questionType === 'PARAGRAPH' || question.questionType === 'IMAGE') && (
              <Textarea rows={question.questionType === 'SHORT_ANSWER' ? 3 : 8} value={drafts[question.id] || ''} onChange={(event) => setDrafts({ ...drafts, [question.id]: event.target.value })} onBlur={() => void persist(question.id, drafts[question.id] || '')} />
            )}
            {question.questionType === 'FILE' && (
              <div className="grid gap-2">
                {question.fileName && <p className="text-sm">Saved file: {question.fileName}</p>}
                <Input type="file" onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const body = new FormData();
                  body.append('questionId', question.id);
                  body.append('file', file);
                  setSaveState('Saving…');
                  try {
                    const response = await apiClient.post(`/assessments/attempts/${paper.attempt.id}/file`, body);
                    const next = response.data?.data as ExamPaper;
                    setQuestions(next.questions);
                    setSaveState('Saved');
                  } catch (err) {
                    setSaveState('Not saved — retrying');
                    setWarn(getErrorMessage(err));
                  }
                }} />
              </div>
            )}
            {question.questionType === 'SPEAK' && (
              <VoiceRecorder label="Record your answer or upload an audio file" onRecorded={async (file) => {
                if (!file) return;
                const body = new FormData();
                body.append('questionId', question.id);
                body.append('file', file);
                setSaveState('Saving…');
                try {
                  const response = await apiClient.post(`/assessments/attempts/${paper.attempt.id}/file`, body);
                  const next = response.data?.data as ExamPaper;
                  setQuestions(next.questions);
                  setSaveState('Saved');
                } catch (err) {
                  setSaveState('Not saved — retrying');
                  setWarn(getErrorMessage(err));
                }
              }} />
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {!sequential && <Button type="button" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</Button>}
            <Button type="button" variant="outline" onClick={() => { const next = !review[question.id]; setReview({ ...review, [question.id]: next }); void persist(question.id, drafts[question.id] || '', next); }}>{review[question.id] ? 'Unmark review' : 'Mark for review'}</Button>
            <Button type="button" disabled={index === questions.length - 1} onClick={() => { setVisited({ ...visited, [questions[index + 1].id]: true }); setIndex(index + 1); }}>Next</Button>
          </div>
          </div>
        </main>
        <aside className="border-t p-4 md:border-l md:border-t-0">
          <button type="button" className="mb-3 flex min-h-11 w-full items-center justify-between rounded-md border px-3 text-sm font-semibold md:hidden" onClick={() => setPaletteOpen((open) => !open)}>
            <span>{counts.done} of {questions.length} answered</span>
            <span>{paletteOpen ? 'Hide' : 'Questions'}</span>
          </button>
          <div className={paletteOpen ? 'block' : 'hidden md:block'}>
          <p className="text-sm font-semibold">{counts.done} of {questions.length} answered</p>
          <p className="mb-3 text-xs text-muted-foreground">{counts.marked} marked for review</p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((item, itemIndex) => {
              const state = review[item.id] ? 'Review' : answered(item, drafts[item.id] || '') ? 'Answered' : visited[item.id] ? 'Seen' : 'New';
              const locked = sequential && itemIndex !== index;
              const tone = itemIndex === index
                ? 'border-primary bg-primary text-primary-foreground'
                : review[item.id]
                  ? 'border-brown-border bg-brown-soft text-brown'
                  : answered(item, drafts[item.id] || '')
                    ? 'border-primary/30 bg-secondary text-primary'
                    : 'border-border bg-card text-muted-foreground hover:bg-secondary';
              return (
                <button key={item.id} type="button" disabled={locked} aria-label={`Question ${itemIndex + 1}, ${state}`} className={`h-10 rounded border text-sm font-semibold ${tone} ${locked ? 'opacity-40' : ''}`} onClick={() => { setVisited({ ...visited, [item.id]: true }); setIndex(itemIndex); }}>{itemIndex + 1}</button>
              );
            })}
          </div>
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            <li>Green fill: current question</li>
            <li>Pale green: answered. Pale brown: marked for review.</li>
          </ul>
          </div>
        </aside>
      </div>
      {confirm && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-foreground/40 p-4">
          <div className="grid w-full max-w-md gap-4 rounded-xl border bg-card p-6">
            <h3 className="text-lg font-semibold">Submit this attempt for review?</h3>
            <p className="text-sm">{counts.done} answered, {counts.open} unanswered, {counts.marked} marked for review. Your trainer can then grade the written, file, and spoken answers.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Return to the exam</Button>
              <Button type="button" disabled={busy} onClick={() => void finish('')}>{busy ? 'Submitting…' : 'Submit for review'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
