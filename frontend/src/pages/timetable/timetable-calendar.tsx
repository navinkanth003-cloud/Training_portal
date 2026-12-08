import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/shared/status-badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { apiClient } from '@/lib/axios';
import { SessionRow } from '@/hooks/use-overview';
import { useAuth } from '@/hooks/use-auth';

function mondayOf(offset: number) {
  const now = new Date();
  const day = now.getDay();
  const diff = (day === 0 ? -6 : 1 - day) + offset * 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export const TimetablePage: React.FC = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const canRun = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER']);
  const [week, setWeek] = useState(0);
  const [batchId, setBatchId] = useState('ALL');
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [batches, setBatches] = useState<{ id: string; batchName: string }[]>([]);
  const [modules, setModules] = useState<{ id: string; title: string; dayNumber: number }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<SessionRow | null>(null);
  const [form, setForm] = useState({ batchId: '', moduleId: '', teacherId: '', sessionDate: '', startTime: '09:00', endTime: '12:00', notes: '' });
  const [edit, setEdit] = useState({ sessionDate: '', startTime: '09:00', endTime: '12:00', teacherId: '', notes: '' });
  const [classNotes, setClassNotes] = useState({ topicsCovered: '', activitiesConducted: '', notes: '' });
  const [savedNotes, setSavedNotes] = useState('');

  const range = useMemo(() => {
    const start = mondayOf(week);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start, end };
  }, [week]);

  const load = async () => {
    try {
      const rows = await apiGet<SessionRow[]>('/timetable', {
        fromDate: iso(range.start),
        toDate: iso(range.end),
        batchId: batchId === 'ALL' ? undefined : batchId,
      });
      const batchPage = await apiGet<SpringPage<{ id: string; batchName: string; programmeId: string }>>('/batches', { page: 0, size: 50 });
      const teacherRows = hasRole('STUDENT')
        ? []
        : rowsOf(await apiGet<SpringPage<{ id: string; fullName: string }>>('/teachers', { page: 0, size: 50 }));
      const nextBatches = rowsOf(batchPage);
      setSessions(rows ?? []);
      setBatches(nextBatches);
      setTeachers(teacherRows);
      if (nextBatches[0]) {
        const moduleRows = await apiGet<{ id: string; title: string; dayNumber: number }[]>(`/curriculum/programmes/${nextBatches[0].programmeId}/modules`).catch(() => []);
        setModules(moduleRows ?? []);
        setForm((current) => ({
          ...current,
          batchId: current.batchId || nextBatches[0].id,
          moduleId: current.moduleId || moduleRows?.[0]?.id || '',
          teacherId: current.teacherId || teacherRows[0]?.id || '',
          sessionDate: current.sessionDate || iso(new Date()),
        }));
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, [week, batchId]);

  const createSession = async () => {
    try {
      const payload = {
        batchId: form.batchId,
        moduleId: form.moduleId || null,
        sessionDate: form.sessionDate,
        startTime: form.startTime,
        endTime: form.endTime,
        teacherIds: form.teacherId ? [form.teacherId] : [],
        notes: form.notes,
      };
      const report = await apiSend<{ hasConflicts: boolean; errors: string[] }>('post', '/timetable/validate', payload);
      if (report.hasConflicts) {
        setError(report.errors.join(' '));
        return;
      }
      await apiSend('post', '/timetable/sessions', payload);
      setNotice('Session added to the timetable.');
      setOpen(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const run = async (path: string, message: string) => {
    if (!selected) return;
    try {
      await apiSend('post', path, path.includes('complete') ? classNotes : undefined);
      setNotice(message);
      setSelected(null);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={hasRole('TEACHER') ? 'My schedule' : hasRole('STUDENT') ? 'Timetable' : 'Timetable'}
        description={canEdit
          ? `${iso(range.start)} to ${iso(range.end)}. An admin adds a class and assigns the trainer. Trainers and students follow the timetable.`
          : `${iso(range.start)} to ${iso(range.end)}. Your college or the programme admin sets these classes.`}
      >
        <Button size="sm" variant="outline" onClick={async () => {
          const response = await apiClient.get('/timetable/calendar.ics', { responseType: 'blob' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(response.data);
          link.download = 'ptms-timetable.ics';
          link.click();
        }}>Download calendar</Button>
        {canEdit && <Button size="sm" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add session</Button>}
      </PageHeader>
      <Banner error={error} notice={notice} />
      {sessions.some((session) => session.status === 'CANCELLED' || session.status === 'POSTPONED') && (
        <p className="text-sm text-warning">This week includes a cancelled or postponed session. Check the status on each row.</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => setWeek((value) => value - 1)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="outline" size="sm" onClick={() => setWeek(0)}>This week</Button>
        <Button variant="outline" size="icon" onClick={() => setWeek((value) => value + 1)}><ChevronRight className="h-4 w-4" /></Button>
        <Select value={batchId} onValueChange={setBatchId}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All batches</SelectItem>
            {batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-3">
        {sessions.length === 0 && <p className="text-sm text-muted-foreground">No sessions in this week.</p>}
        {sessions.map((session) => (
          <Card key={session.id}>
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{session.batchName}</p>
                  <StatusBadge status={session.status} />
                </div>
                <p className="text-sm">{session.moduleTitle || 'Module not set'} • {session.roomName || 'Room not set'}</p>
                <p className="text-xs text-muted-foreground">{session.sessionDate} • {session.startTime}–{session.endTime} • {(session.teachers ?? []).map((teacher) => teacher.teacherName).join(', ')}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => {
                setSelected(session);
                setEdit({
                  sessionDate: session.sessionDate,
                  startTime: session.startTime.slice(0, 5),
                  endTime: session.endTime.slice(0, 5),
                  teacherId: session.teachers?.[0]?.teacherId || '',
                  notes: session.notes || '',
                });
              }}>Open</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add a session</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Batch</Label>
            <Select value={form.batchId} onValueChange={(batchIdValue) => setForm({ ...form, batchId: batchIdValue })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Day module</Label>
            <Select value={form.moduleId} onValueChange={(moduleId) => setForm({ ...form, moduleId })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{modules.map((moduleRow) => <SelectItem key={moduleRow.id} value={moduleRow.id}>Day {moduleRow.dayNumber}: {moduleRow.title}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Trainer</Label>
            <Select value={form.teacherId} onValueChange={(teacherId) => setForm({ ...form, teacherId })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{teachers.map((teacher) => <SelectItem key={teacher.id} value={teacher.id}>{teacher.fullName}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Date</Label><Input type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Start</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
              <div><Label>End</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
            </div>
            <Label>Notes</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={createSession}>Check conflicts and save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selected)} onOpenChange={(value) => !value && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{selected?.batchName} • {selected?.sessionDate}</DialogTitle></DialogHeader>
          <p className="text-sm">{selected?.moduleTitle}</p>
          <p className="text-sm text-muted-foreground">{selected?.startTime}–{selected?.endTime} • {selected?.status} • {(selected?.teachers ?? []).map((teacher) => teacher.teacherName).join(', ')}</p>
          {canEdit && selected && (
            <div className="grid gap-2">
              <Label>Trainer</Label>
              <Select value={edit.teacherId} onValueChange={(teacherId) => setEdit({ ...edit, teacherId })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{teachers.map((teacher) => <SelectItem key={teacher.id} value={teacher.id}>{teacher.fullName}</SelectItem>)}</SelectContent>
              </Select>
              <Label>Date</Label><Input type="date" value={edit.sessionDate} onChange={(event) => setEdit({ ...edit, sessionDate: event.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Start</Label><Input type="time" value={edit.startTime} onChange={(event) => setEdit({ ...edit, startTime: event.target.value })} /></div>
                <div><Label>End</Label><Input type="time" value={edit.endTime} onChange={(event) => setEdit({ ...edit, endTime: event.target.value })} /></div>
              </div>
              <Label>Notes</Label><Input value={edit.notes} onChange={(event) => setEdit({ ...edit, notes: event.target.value })} />
              <Button onClick={async () => {
                try {
                  await apiSend('put', `/timetable/sessions/${selected.id}`, {
                    sessionDate: edit.sessionDate,
                    startTime: edit.startTime,
                    endTime: edit.endTime,
                    teacherIds: edit.teacherId ? [edit.teacherId] : [],
                    notes: edit.notes,
                  });
                  setNotice('Session updated.');
                  setSelected(null);
                  await load();
                } catch (err) {
                  setError(getErrorMessage(err));
                }
              }}>Save session</Button>
            </div>
          )}
          {savedNotes && <p className="text-sm">{savedNotes}</p>}
          {canRun && selected?.status === 'IN_PROGRESS' && (
            <div className="grid gap-2">
              <Label>Topics covered</Label>
              <Textarea value={classNotes.topicsCovered} onChange={(event) => setClassNotes({ ...classNotes, topicsCovered: event.target.value })} />
              <Label>Activities</Label>
              <Textarea value={classNotes.activitiesConducted} onChange={(event) => setClassNotes({ ...classNotes, activitiesConducted: event.target.value })} />
              <Label>Notes for the next class</Label>
              <Textarea value={classNotes.notes} onChange={(event) => setClassNotes({ ...classNotes, notes: event.target.value })} />
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={async () => {
              if (!selected) return;
              try {
                const record = await apiGet<{ topicsCovered?: string; activitiesConducted?: string; notes?: string }>(`/sessions/${selected.id}/completion`);
                setSavedNotes([record.topicsCovered, record.activitiesConducted, record.notes].filter(Boolean).join(' • ') || 'No class notes yet.');
              } catch (err) {
                setSavedNotes(getErrorMessage(err));
              }
            }}>Class notes</Button>
            {canRun && <Link to={`/attendance/mark?sessionId=${selected?.id}`}><Button variant="outline">Mark attendance</Button></Link>}
            {canRun && selected?.status === 'SCHEDULED' && <Button onClick={() => run(`/sessions/${selected.id}/start`, 'Session started.')}>Start</Button>}
            {canRun && selected?.status === 'IN_PROGRESS' && <Button onClick={() => run(`/sessions/${selected.id}/complete`, 'Session completed.')}>Complete</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
