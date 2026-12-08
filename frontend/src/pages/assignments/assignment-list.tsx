import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/shared/status-badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus } from 'lucide-react';
import { apiDownload, apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { StudentAssignments } from './student-assignments';
import { RemoteAudio } from '@/components/shared/voice-recorder';

interface Assignment { id: string; title: string; description?: string; instructions?: string; moduleTitle?: string; batchName?: string; dueAt?: string; status: string; submissionCount: number; createdByName?: string; hasPromptAudio?: boolean; responseType?: string; audienceLabel?: string; }
interface BatchStudent { studentId: string; registerNumber: string; fullName: string; }
interface Submission { id: string; studentName: string; registerNumber: string; content?: string; fileName?: string; status: string; marks?: number; teacherComments?: string; audioName?: string; }
interface Batch { id: string; batchName: string; programmeId: string; }
interface Module { id: string; title: string; dayNumber: number; }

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
  const [marks, setMarks] = useState('8');
  const [comments, setComments] = useState('');
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState({ title: '', description: '', instructions: '', batchId: '', moduleId: '', dueAt: '', responseType: 'WRITTEN', audience: 'ALL', studentIds: [] as string[] });
  const [batchStudents, setBatchStudents] = useState<BatchStudent[]>([]);

  const load = async () => {
    try {
      const [page, batchPage] = await Promise.all([
        apiGet<SpringPage<Assignment>>('/assignments', { page: 0, size: 200 }),
        apiGet<SpringPage<Batch>>('/batches', { page: 0, size: 50 }),
      ]);
      const nextBatches = rowsOf(batchPage);
      setRows(rowsOf(page));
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
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (editingId) {
        await apiSend('put', `/assignments/${editingId}`, {
          title: form.title,
          description: form.description,
          instructions: form.instructions,
          dueAt: form.dueAt ? `${form.dueAt}T18:00:00` : null,
          responseType: form.responseType,
        });
        setNotice('Assignment updated.');
      } else {
        await apiSend('post', '/assignments', {
          title: form.title,
          description: form.description,
          instructions: form.instructions,
          batchId: form.batchId,
          moduleId: form.moduleId,
          dueAt: form.dueAt ? `${form.dueAt}T18:00:00` : null,
          allowResubmission: true,
          responseType: form.responseType,
          studentIds: form.audience === 'GROUP' ? form.studentIds : [],
        });
        setNotice('Assignment created.');
      }
      setOpen(false);
      setEditingId('');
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
    }));
    setOpen(true);
  };

  const openSubmissions = async (assignment: Assignment) => {
    setCurrent(assignment);
    try {
      const result = await apiGet<Submission[]>(`/assignments/${assignment.id}/submissions`);
      setSubmissions(result ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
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

  const evaluate = async (id: string) => {
    try {
      await apiSend('put', `/assignments/submissions/${id}/evaluate`, { marks: Number(marks), teacherComments: comments });
      setNotice('Submission evaluated.');
      if (current) await openSubmissions(current);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Assignments" description={seesEveryTrainer ? 'Every assignment set for the batches you can access, with the trainer who assigned it.' : 'Work for the batches you teach. Add a new assignment or edit one that is already set. Students see it on their own login.'}>
        <Button size="sm" variant="outline" onClick={async () => {
          try {
            const sent = await apiSend<number>('post', '/assignments/remind');
            setNotice(`Reminder sent to ${sent} students with work due within two days.`);
          } catch (err) {
            setError(getErrorMessage(err));
          }
        }}>Remind due work</Button>
        <Button size="sm" onClick={() => { setEditingId(''); setForm((current) => ({ ...current, title: '', description: '', instructions: '', dueAt: '', responseType: 'WRITTEN', audience: 'ALL', studentIds: [] })); setOpen(true); }}><Plus className="mr-2 h-4 w-4" /> New assignment</Button>
      </PageHeader>
      <Banner error={error} notice={notice} />
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No assignments yet.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((assignment) => (
          <Card key={assignment.id}>
            <CardHeader>
              <div className="flex items-center justify-between"><CardTitle className="text-base">{assignment.title}</CardTitle><StatusBadge status={assignment.status} /></div>
              <CardDescription>{assignment.moduleTitle} • {assignment.batchName} • Assigned by {assignment.createdByName || 'a trainer'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm">{assignment.description}</p>
              <p className="text-xs text-muted-foreground">{assignment.audienceLabel || 'Every student in the batch'} • {assignment.submissionCount} submissions{assignment.dueAt ? ` • due ${assignment.dueAt.replace('T', ' ').slice(0, 16)}` : ''}</p>
              {assignment.hasPromptAudio && <RemoteAudio url={`/assignments/${assignment.id}/prompt-audio`} />}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => openSubmissions(assignment)}>Review submissions</Button>
                <Button size="sm" variant="outline" onClick={() => startEdit(assignment)}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => removeAssignment(assignment)}>Delete</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingId ? 'Edit assignment' : 'New assignment'}</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Label>Instructions</Label><Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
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
              </SelectContent>
            </Select>
            {form.responseType === 'SPEAK' && <p className="text-xs text-muted-foreground">Students record their voice or upload an audio file from their own login. You play it when you review the submission.</p>}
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
          <DialogFooter><Button onClick={save} disabled={!form.title || (form.audience === 'GROUP' && form.studentIds.length === 0)}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(current)} onOpenChange={(value) => !value && setCurrent(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{current?.title}</DialogTitle></DialogHeader>
          {submissions.length === 0 && <p className="text-sm text-muted-foreground">No student has submitted this yet. Students submit from their own login.</p>}
          {submissions.map((submission) => (
            <div key={submission.id} className="space-y-2 rounded border p-3 text-sm">
              <p className="font-medium">{submission.registerNumber} • {submission.studentName} • {submission.status}</p>
              <p>{submission.content}</p>
              {submission.audioName && (
                <div className="grid gap-1">
                  <p className="text-xs text-muted-foreground">Student recording</p>
                  <RemoteAudio url={`/assignments/submissions/${submission.id}/audio`} />
                </div>
              )}
              {submission.fileName && <Button size="sm" variant="outline" onClick={() => apiDownload(`/assignments/submissions/${submission.id}/file`, submission.fileName || 'submission')}>Download {submission.fileName}</Button>}
              <p className="text-xs text-muted-foreground">{submission.marks != null ? `Marks ${submission.marks}. ${submission.teacherComments || ''}` : 'Not evaluated'}</p>
              <div className="grid grid-cols-2 gap-2">
                <Input value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="Marks" />
                <Input value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Comment" />
              </div>
              <Button size="sm" onClick={() => evaluate(submission.id)}>Save evaluation</Button>
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </div>
  );
};
