import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/shared/status-badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyQueue, Meter, QueueBadge, QueueHeading, SummaryTiles, formatWhen } from '@/components/shared/queue';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus } from 'lucide-react';
import { apiDownload, apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

function splitCsv(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}
import { useAuth } from '@/hooks/use-auth';
import { StudentAssignments } from './student-assignments';
import { RemoteAudio } from '@/components/shared/voice-recorder';

interface Assignment { id: string; title: string; description?: string; instructions?: string; moduleTitle?: string; batchName?: string; dueAt?: string; status: string; submissionCount: number; createdByName?: string; hasPromptAudio?: boolean; hasPromptImage?: boolean; responseType?: string; audienceLabel?: string; pendingGradeCount?: number; evaluatedCount?: number; }
interface BatchStudent { studentId: string; registerNumber: string; fullName: string; }
interface Submission { id: string; studentName: string; registerNumber: string; content?: string; fileName?: string; status: string; marks?: number; teacherComments?: string; audioName?: string; submittedAt?: string; }
interface Batch { id: string; batchName: string; programmeId: string; }
interface Module { id: string; title: string; dayNumber: number; }

function submissionList(value: unknown): Submission[] {
  if (Array.isArray(value)) return value as Submission[];
  if (value && typeof value === 'object' && Array.isArray((value as { content?: unknown }).content)) {
    return (value as { content: Submission[] }).content;
  }
  return [];
}

function reviewCounts(assignment: Assignment, list?: Submission[]) {
  if (list) {
    let pending = 0;
    let evaluated = 0;
    for (const submission of list) {
      const status = (submission.status || '').toUpperCase();
      if (status === 'EVALUATED') evaluated += 1;
      else if (status !== 'DRAFT') pending += 1;
    }
    return { pending, evaluated };
  }
  const evaluated = assignment.evaluatedCount || 0;
  const fromTotal = Math.max(0, (assignment.submissionCount || 0) - evaluated);
  return { pending: Math.max(assignment.pendingGradeCount || 0, fromTotal), evaluated };
}

export const AssignmentListPage: React.FC = () => {
  const { hasRole } = useAuth();
  if (hasRole('STUDENT')) return <StudentAssignments />;
  return <StaffAssignmentList />;
};

const StaffAssignmentList: React.FC = () => {
  const { hasRole } = useAuth();
  const seesEveryTrainer = hasRole(['COLLEGE_ADMIN', 'VENDOR_ADMIN']);
  const [rows, setRows] = useState<Assignment[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { marks: string; comments: string }>>({});
  const [sortMode, setSortMode] = useState<'queue' | 'name' | 'time'>('queue');
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [trainerFilter, setTrainerFilter] = useState('ALL');
  const [archiveLimit, setArchiveLimit] = useState(6);
  const [reviewError, setReviewError] = useState('');
  const [byAssignment, setByAssignment] = useState<Record<string, Submission[]>>({});
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState({ title: '', description: '', instructions: '', batchId: '', moduleId: '', dueAt: '', responseType: 'WRITTEN', audience: 'ALL', studentIds: [] as string[], image: null as File | null, audio: null as File | null });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetText, setSheetText] = useState('');
  const [batchStudents, setBatchStudents] = useState<BatchStudent[]>([]);

  const load = async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [page, batchPage] = await Promise.all([
        apiGet<SpringPage<Assignment>>('/assignments', { page: 0, size: 200 }),
        apiGet<SpringPage<Batch>>('/batches', { page: 0, size: 50 }),
      ]);
      const nextBatches = rowsOf(batchPage);
      const nextRows = rowsOf(page);
      let reviewProblem = '';
      const found = await Promise.all(nextRows.map(async (assignment) => {
        try {
          return [assignment.id, submissionList(await apiGet<unknown>(`/assignments/${assignment.id}/submissions`))] as const;
        } catch (err) {
          if (!reviewProblem) reviewProblem = getErrorMessage(err);
          return [assignment.id, undefined] as const;
        }
      }));
      const nextMap: Record<string, Submission[]> = {};
      for (const [id, list] of found) {
        if (list) nextMap[id] = list;
      }
      const submissionsUnreadable = Boolean(reviewProblem) && nextRows.length > 0 && Object.keys(nextMap).length === 0;
      setRows(nextRows);
      setByAssignment(nextMap);
      setBatches(nextBatches);
      if (nextBatches[0]) {
        const moduleRows = await apiGet<Module[]>(`/curriculum/programmes/${nextBatches[0].programmeId}/modules`).catch(() => []);
        setModules(moduleRows ?? []);
        const nextBatchId = form.batchId || nextBatches[0].id;
        setForm((currentForm) => ({ ...currentForm, batchId: currentForm.batchId || nextBatches[0].id, moduleId: currentForm.moduleId || moduleRows?.[0]?.id || '' }));
        if (nextBatchId) {
          const enrolled = await apiGet<BatchStudent[]>(`/batches/${nextBatchId}/students`).catch(() => []);
          setBatchStudents(enrolled ?? []);
        }
      }
      setError(submissionsUnreadable ? reviewProblem : '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      const imageFileName = form.image?.name;
      const imageBase64 = form.image ? await fileToBase64(form.image) : undefined;
      const audioFileName = form.audio?.name;
      const audioBase64 = form.audio ? await fileToBase64(form.audio) : undefined;
      if (editingId) {
        await apiSend<Assignment>('put', `/assignments/${editingId}`, {
          title: form.title,
          description: form.description,
          instructions: form.instructions,
          dueAt: form.dueAt ? `${form.dueAt}T18:00:00` : null,
          responseType: form.responseType,
          imageFileName,
          imageBase64,
          audioFileName,
          audioBase64,
        });
      } else {
        await apiSend<Assignment>('post', '/assignments', {
          title: form.title,
          description: form.description,
          instructions: form.instructions,
          batchId: form.batchId,
          moduleId: form.moduleId,
          dueAt: form.dueAt ? `${form.dueAt}T18:00:00` : null,
          allowResubmission: true,
          responseType: form.responseType,
          studentIds: form.audience === 'GROUP' ? form.studentIds : [],
          imageFileName,
          imageBase64,
          audioFileName,
          audioBase64,
        });
      }
      setNotice(editingId ? 'Assignment updated.' : 'Assignment created.');
      setOpen(false);
      setEditingId('');
      setForm((current) => ({ ...current, image: null }));
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const startEdit = (assignment: Assignment) => {
    setEditingId(assignment.id);
    setForm((current) => ({
      ...current,
      title: assignment.title,
      description: assignment.description || '',
      instructions: assignment.instructions || '',
      dueAt: assignment.dueAt ? assignment.dueAt.slice(0, 10) : '',
      responseType: assignment.responseType || 'WRITTEN',
      image: null,
    }));
    setOpen(true);
  };

  const openSubmissions = async (assignment: Assignment) => {
    setCurrent(assignment);
    try {
      const result = await apiGet<Submission[]>(`/assignments/${assignment.id}/submissions`);
      const next = submissionList(result);
      setReviewError('');
      setSubmissions(next);
      setByAssignment((currentMap) => ({ ...currentMap, [assignment.id]: next }));
      setGradeDrafts(Object.fromEntries(next.map((submission) => [submission.id, {
        marks: submission.marks != null ? String(submission.marks) : '',
        comments: submission.teacherComments || '',
      }])));
    } catch (err) {
      setReviewError(getErrorMessage(err));
      setSubmissions([]);
    }
  };

  const removeAssignment = async (assignment: Assignment) => {
    if (!window.confirm(`Delete "${assignment.title}"? Submissions and grades for this assignment are removed too.`)) return;
    try {
      await apiSend('delete', `/assignments/${assignment.id}`);
      if (current?.id === assignment.id) setCurrent(null);
      setNotice('Assignment deleted.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const sortedSubmissions = (items: Submission[]) => {
    const rank = (status: string) => (status === 'EVALUATED' ? 2 : status === 'DRAFT' ? 1 : 0);
    return items.slice().sort((left, right) => {
      if (sortMode === 'name') return (left.registerNumber || '').localeCompare(right.registerNumber || '') || left.studentName.localeCompare(right.studentName);
      if (sortMode === 'time') return (right.submittedAt || '').localeCompare(left.submittedAt || '');
      return rank(left.status) - rank(right.status) || (left.submittedAt || '').localeCompare(right.submittedAt || '');
    });
  };

  const reviewDirty = submissions.some((submission) => {
    if (submission.status === 'EVALUATED' || submission.status === 'DRAFT') return false;
    const draft = gradeDrafts[submission.id];
    if (!draft) return false;
    const savedMarks = submission.marks != null ? String(submission.marks) : '';
    return draft.marks !== savedMarks || draft.comments !== (submission.teacherComments || '');
  });

  const evaluate = async (id: string) => {
    const draft = gradeDrafts[id] ?? { marks: '', comments: '' };
    try {
      await apiSend('put', `/assignments/submissions/${id}/evaluate`, { marks: Number(draft.marks), teacherComments: draft.comments });
      setNotice('Submission evaluated.');
      setReviewError('');
      if (current) await openSubmissions(current);
      await load(true);
    } catch (err) {
      setReviewError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Assignments">
        <Button size="sm" variant="outline" className="min-h-10" onClick={async () => {
          try {
            const sent = await apiSend<number>('post', '/assignments/remind');
            setNotice(`Reminder sent to ${sent} students with work due within two days.`);
          } catch (err) {
            setError(getErrorMessage(err));
          }
        }}>Remind due work</Button>
        <Button size="sm" variant="outline" className="min-h-10" onClick={() => setSheetOpen(true)}>Import a sheet</Button>
        <Button size="sm" className="min-h-10" onClick={() => { setEditingId(''); setForm((current) => ({ ...current, title: '', description: '', instructions: '', dueAt: '', responseType: 'WRITTEN', audience: 'ALL', studentIds: [], image: null, audio: null })); setOpen(true); }}><Plus className="mr-2 h-4 w-4" /> Create assignment</Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      {error && <Button size="sm" variant="outline" onClick={() => load()}>Try again</Button>}
      {loading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      )}
      {!loading && rows.length === 0 && <EmptyQueue title="No assignments created yet." />}
      {!loading && rows.length > 0 && (() => {
        const batches = Array.from(new Set(rows.map((assignment) => assignment.batchName || 'No batch')));
        const trainers = Array.from(new Set(rows.map((assignment) => assignment.createdByName || 'a trainer')));
        const filtered = rows.filter((assignment) => {
          const needle = query.trim().toLowerCase();
          if (needle && !`${assignment.title} ${assignment.createdByName || ''}`.toLowerCase().includes(needle)) return false;
          if (batchFilter !== 'ALL' && (assignment.batchName || 'No batch') !== batchFilter) return false;
          if (trainerFilter !== 'ALL' && (assignment.createdByName || 'a trainer') !== trainerFilter) return false;
          return true;
        });
        const counted = (assignment: Assignment) => reviewCounts(assignment, byAssignment[assignment.id]);
        const needs = filtered.filter((assignment) => counted(assignment).pending > 0);
        const waiting = filtered.filter((assignment) => counted(assignment).pending === 0 && counted(assignment).evaluated === 0);
        const reviewed = filtered.filter((assignment) => counted(assignment).pending === 0 && counted(assignment).evaluated > 0);
        return (
          <>
            <SummaryTiles tiles={[
              { label: 'Needs review', value: filtered.reduce((sum, assignment) => sum + counted(assignment).pending, 0), unit: 'submissions', emphasis: true },
              { label: 'Awaiting submissions', value: waiting.length, unit: 'assignments' },
              { label: 'Reviewed', value: filtered.reduce((sum, assignment) => sum + counted(assignment).evaluated, 0), unit: 'submissions' },
            ]} />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Input className="h-11 sm:max-w-xs" value={query} placeholder="Search by title" aria-label="Search assignments by title" onChange={(event) => setQuery(event.target.value)} />
              <Select value={batchFilter} onValueChange={setBatchFilter}>
                <SelectTrigger className="h-11 sm:w-56" aria-label="Filter by batch"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All batches</SelectItem>
                  {batches.map((batch) => <SelectItem key={batch} value={batch}>{batch}</SelectItem>)}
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
              { key: 'needs', title: 'Needs review', items: needs },
              { key: 'waiting', title: 'Awaiting submissions', items: waiting },
              { key: 'done', title: 'Reviewed', items: reviewed },
            ].map((group) => (
              <section key={group.key} className="space-y-3">
                <QueueHeading title={group.title} />
                {group.items.length === 0 && group.key === 'needs' && <EmptyQueue title="Everything is up to date." />}
                {group.items.length === 0 && group.key === 'waiting' && <EmptyQueue title="No assignment is waiting on students." />}
                {group.items.length === 0 && group.key === 'done' && <EmptyQueue title="No reviewed assignments yet." />}
                {group.key === 'done' ? (
                  <div className="space-y-2">
                    {group.items.slice(0, archiveLimit).map((assignment) => (
                      <div key={assignment.id} className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{assignment.title}</p>
                            <QueueBadge tone="done">Reviewed</QueueBadge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{assignment.moduleTitle} · {assignment.batchName} · Set by {assignment.createdByName || 'a trainer'}</p>
                          <p className="mt-1 text-sm tabular-nums text-muted-foreground">{counted(assignment).evaluated} reviewed</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="min-h-10" onClick={() => openSubmissions(assignment)}>View feedback</Button>
                          <Button size="sm" variant="outline" onClick={() => startEdit(assignment)}>Edit</Button>
                          <Button size="sm" variant="destructive" onClick={() => removeAssignment(assignment)}>Delete</Button>
                        </div>
                      </div>
                    ))}
                    {group.items.length > archiveLimit && <Button size="sm" variant="outline" onClick={() => setArchiveLimit((currentLimit) => currentLimit + 6)}>Load more</Button>}
                  </div>
                ) : (
                  <div className={group.key === 'needs' ? 'grid gap-4' : 'grid gap-4 md:grid-cols-2'}>
                    {group.items.map((assignment) => {
                      const pending = counted(assignment).pending;
                      const reviewedCount = counted(assignment).evaluated;
                      const overdue = Boolean(assignment.dueAt && new Date(assignment.dueAt).getTime() < Date.now());
                      return (
                        <Card key={assignment.id} className="transition-colors hover:border-primary/40">
                          <CardHeader>
                            <div className="flex items-start justify-between gap-2">
                              <CardTitle className="text-base">{assignment.title}</CardTitle>
                              <div className="flex flex-wrap justify-end gap-1">
                                <QueueBadge tone={group.key === 'needs' ? 'attention' : 'neutral'}>{group.key === 'needs' ? 'Needs review' : 'Awaiting submission'}</QueueBadge>
                                {overdue && <QueueBadge tone="attention">Overdue</QueueBadge>}
                              </div>
                            </div>
                            <CardDescription>
                              {assignment.moduleTitle} · {assignment.batchName} · Set by {assignment.createdByName || 'a trainer'}
                              {assignment.dueAt ? ` · Due ${formatWhen(assignment.dueAt)}` : ''}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {assignment.description && <p className="line-clamp-2 text-sm text-muted-foreground">{assignment.description}</p>}
                            <p className="text-sm tabular-nums text-muted-foreground">
                              {group.key === 'needs'
                                ? `${pending + reviewedCount} submitted · ${reviewedCount} reviewed · ${pending} awaiting review`
                                : 'No submitted work yet.'}
                            </p>
                            {group.key === 'needs' && <Meter label="Review progress" value={reviewedCount} max={pending + reviewedCount} />}
                            {assignment.hasPromptAudio && <RemoteAudio url={`/assignments/${assignment.id}/prompt-audio`} />}
                            <div className="flex flex-wrap gap-2">
                              <Button size="sm" className="min-h-10 w-full sm:w-auto" onClick={() => openSubmissions(assignment)}>{group.key === 'needs' ? 'Review submissions' : 'Check submissions'}</Button>
                              <Button size="sm" variant="outline" onClick={() => startEdit(assignment)}>Edit</Button>
                              <Button size="sm" variant="destructive" onClick={() => removeAssignment(assignment)}>Delete</Button>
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

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden">
          <DialogHeader className="shrink-0 pr-8"><DialogTitle>Import assignments</DialogTitle></DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
            <p className="text-sm text-muted-foreground">One assignment per row: title, description, instructions, due date (YYYY-MM-DD), answer type. Answer type is WRITTEN or SPEAK. Listening assignments need a clip, so add those from Create assignment. Every row uses the batch and module chosen here.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Batch</Label>
                <Select value={form.batchId} onValueChange={(batchId) => setForm({ ...form, batchId })}>
                  <SelectTrigger><SelectValue placeholder="Select batch" /></SelectTrigger>
                  <SelectContent>{batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Module</Label>
                <Select value={form.moduleId} onValueChange={(moduleId) => setForm({ ...form, moduleId })}>
                  <SelectTrigger><SelectValue placeholder="Select module" /></SelectTrigger>
                  <SelectContent>{modules.map((moduleRow) => <SelectItem key={moduleRow.id} value={moduleRow.id}>Day {moduleRow.dayNumber}: {moduleRow.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <Textarea rows={8} value={sheetText} onChange={(event) => setSheetText(event.target.value)} placeholder={'title,description,instructions,due,answer\nWeek 1 reflection,Write about the first session,Use full sentences,2026-12-20,WRITTEN'} />
          </div>
          <DialogFooter className="shrink-0">
            <Button onClick={async () => {
              const lines = sheetText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
              const header = lines[0]?.toLowerCase().includes('title');
              const body = header ? lines.slice(1) : lines;
              let created = 0;
              let skipped = 0;
              for (const line of body) {
                const cells = splitCsv(line);
                const title = cells[0];
                if (!title) continue;
                const answer = (cells[4] || 'WRITTEN').toUpperCase();
                if (answer === 'LISTEN' || answer === 'LISTENING') {
                  skipped += 1;
                  continue;
                }
                try {
                  await apiSend('post', '/assignments', {
                    title,
                    description: cells[1] || '',
                    instructions: cells[2] || '',
                    dueAt: cells[3] ? `${cells[3]}T18:00:00` : null,
                    batchId: form.batchId,
                    moduleId: form.moduleId || undefined,
                    allowResubmission: true,
                    responseType: answer === 'SPEAK' || answer === 'SPOKEN' ? 'SPEAK' : 'WRITTEN',
                    studentIds: [],
                  });
                  created += 1;
                } catch (err) {
                  setError(getErrorMessage(err));
                  break;
                }
              }
              setNotice(`Imported ${created} assignment${created === 1 ? '' : 's'}${skipped ? `. ${skipped} listening row${skipped === 1 ? '' : 's'} need a clip, so add those one at a time.` : '.'}`);
              setSheetText('');
              setSheetOpen(false);
              await load();
            }} disabled={!sheetText.trim() || !form.batchId}>Import</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingId ? 'Edit assignment' : 'New assignment'}</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Label>Instructions</Label><Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
            <Label>Image</Label>
            <Input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(event) => setForm({ ...form, image: event.target.files?.[0] ?? null })} />
            {!editingId && (
              <>
                <Label>Batch</Label>
                <Select value={form.batchId} onValueChange={async (batchId) => {
                  setForm({ ...form, batchId, studentIds: [] });
                  const enrolled = await apiGet<BatchStudent[]>(`/batches/${batchId}/students`).catch(() => []);
                  setBatchStudents(enrolled ?? []);
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}</SelectContent>
                </Select>
                <Label>Module</Label>
                <Select value={form.moduleId} onValueChange={(moduleId) => setForm({ ...form, moduleId })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{modules.map((moduleRow) => <SelectItem key={moduleRow.id} value={moduleRow.id}>Day {moduleRow.dayNumber}: {moduleRow.title}</SelectItem>)}</SelectContent>
                </Select>
              </>
            )}
            <Label>Due date</Label><Input type="date" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
            <Label>How the student answers</Label>
            <Select value={form.responseType} onValueChange={(responseType) => setForm({ ...form, responseType })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="WRITTEN">Written answer or a file</SelectItem>
                <SelectItem value="SPEAK">Spoken answer</SelectItem>
                <SelectItem value="LISTEN">Listening clip, then a written answer</SelectItem>
              </SelectContent>
            </Select>
            {form.responseType === 'LISTEN' && (
              <>
                <Label>Listening clip</Label>
                <p className="text-xs text-muted-foreground">Students hear this clip, then write their answer. MP3, WAV, M4A, OGG, or WEBM.</p>
                <Input type="file" accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm,.mp3,.wav,.m4a,.ogg,.webm" onChange={(event) => setForm({ ...form, audio: event.target.files?.[0] ?? null })} />
                {form.audio && <p className="break-words text-xs text-muted-foreground">{form.audio.name}</p>}
              </>
            )}
            {!editingId && (
              <>
                <Label>Who takes it</Label>
                <Select value={form.audience} onValueChange={(audience) => setForm({ ...form, audience, studentIds: audience === 'ALL' ? [] : form.studentIds })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Every student in the batch</SelectItem>
                    <SelectItem value="GROUP">A chosen group</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
            {!editingId && form.audience === 'GROUP' && (
              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>Students in this batch</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={batchStudents.length === 0}
                    onClick={() => {
                      const ids = batchStudents.map((student) => student.studentId);
                      const allSelected = ids.every((id) => form.studentIds.includes(id));
                      setForm({
                        ...form,
                        studentIds: allSelected ? form.studentIds.filter((id) => !ids.includes(id)) : ids,
                      });
                    }}
                  >
                    Select all
                  </Button>
                </div>
                {batchStudents.length === 0 && <p className="text-sm text-muted-foreground">This batch has no students yet.</p>}
                {batchStudents.map((student) => {
                  const selected = form.studentIds.includes(student.studentId);
                  return (
                    <button
                      key={student.studentId}
                      type="button"
                      className={`rounded-md border px-3 py-3 text-left text-sm ${selected ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted'}`}
                      onClick={() => setForm({
                        ...form,
                        studentIds: selected
                          ? form.studentIds.filter((id) => id !== student.studentId)
                          : [...form.studentIds, student.studentId],
                      })}
                    >
                      {selected ? 'Selected • ' : ''}{student.registerNumber} • {student.fullName}
                    </button>
                  );
                })}
                <p className="text-sm text-muted-foreground">{form.studentIds.length} students selected</p>
              </div>
            )}
          </div>
          <DialogFooter><Button onClick={save} disabled={!form.title || (form.audience === 'GROUP' && form.studentIds.length === 0) || (form.responseType === 'LISTEN' && !form.audio && !editingId)}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(current)} onOpenChange={(value) => {
        if (value) return;
        if (reviewDirty && !window.confirm('You have unsaved feedback. Close without saving?')) return;
        setCurrent(null);
      }}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current?.title}</DialogTitle>
            <p className="text-sm text-muted-foreground">{current?.moduleTitle} · {current?.batchName} · Set by {current?.createdByName || 'a trainer'}</p>
          </DialogHeader>
          {reviewError && <p className="text-sm text-brown">{reviewError}</p>}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Sort submissions">
            {([['queue', 'Needs review first'], ['name', 'Student name'], ['time', 'Submission time']] as const).map(([key, label]) => (
              <Button key={key} size="sm" className="min-h-10" variant={sortMode === key ? 'default' : 'outline'} aria-pressed={sortMode === key} onClick={() => setSortMode(key)}>{label}</Button>
            ))}
          </div>
          {submissions.length === 0 && <p className="text-sm text-muted-foreground">No student has submitted this yet.</p>}
          {sortedSubmissions(submissions).map((submission) => {
            const draft = gradeDrafts[submission.id] ?? { marks: submission.marks != null ? String(submission.marks) : '', comments: submission.teacherComments || '' };
            const markInvalid = draft.marks.trim() !== '' && (Number.isNaN(Number(draft.marks)) || Number(draft.marks) < 0);
            return (
              <div key={submission.id} className="space-y-2 rounded border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{submission.registerNumber} · {submission.studentName}</p>
                  <StatusBadge status={submission.status === 'EVALUATED' ? 'EVALUATED' : submission.status === 'LATE' ? 'LATE' : submission.status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED'} />
                </div>
                <p className="text-xs text-muted-foreground">{submission.submittedAt ? `Submitted ${formatWhen(submission.submittedAt)}` : 'No submission time'} · {submission.status === 'EVALUATED' ? 'Reviewed' : submission.status === 'DRAFT' ? 'Draft' : 'Needs review'}</p>
                {submission.content && <p>{submission.content}</p>}
                {submission.audioName && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Student recording</p>
                    <RemoteAudio url={`/assignments/submissions/${submission.id}/audio`} />
                  </div>
                )}
                {submission.fileName && <Button size="sm" variant="outline" onClick={() => apiDownload(`/assignments/submissions/${submission.id}/file`, submission.fileName || 'submission')}>Open {submission.fileName}</Button>}
                {(submission.status || '').toUpperCase() === 'EVALUATED' ? (
                  <p className="text-sm text-muted-foreground">Feedback is final{submission.marks != null ? ` · ${submission.marks} marks` : ''}{submission.teacherComments ? ` · ${submission.teacherComments}` : ''}. It cannot be changed.</p>
                ) : (submission.status || '').toUpperCase() === 'DRAFT' ? (
                  <p className="text-sm text-muted-foreground">This is still a draft.</p>
                ) : (
                  <>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="grid gap-1">
                        <Label>Marks</Label>
                        <Input value={draft.marks} inputMode="decimal" aria-label={`Marks for ${submission.studentName}`} onChange={(event) => setGradeDrafts({ ...gradeDrafts, [submission.id]: { ...draft, marks: event.target.value } })} />
                        {markInvalid && <p className="text-xs text-brown">Enter a mark of 0 or more.</p>}
                      </div>
                      <div className="grid gap-1">
                        <Label>Feedback</Label>
                        <Input value={draft.comments} aria-label={`Feedback for ${submission.studentName}`} onChange={(event) => setGradeDrafts({ ...gradeDrafts, [submission.id]: { ...draft, comments: event.target.value } })} />
                      </div>
                    </div>
                    <Button size="sm" className="min-h-10" disabled={draft.marks.trim() === '' || markInvalid} onClick={() => evaluate(submission.id)}>Save review</Button>
                  </>
                )}
              </div>
            );
          })}
        </DialogContent>
      </Dialog>
    </div>
  );
};
