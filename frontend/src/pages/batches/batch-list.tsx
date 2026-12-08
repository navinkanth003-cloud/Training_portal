import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Link } from 'react-router-dom';
import { Plus, UserCheck } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Programme { id: string; name: string; }
interface BatchRow { id: string; batchName: string; capacity: number; enrolledCount: number; vacancy: number; status: string; programmeName?: string; programmeId: string; }
interface Enrolment { id: string; fullName: string; registerNumber: string; department?: string; }

export const BatchListPage: React.FC = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<BatchRow | null>(null);
  const [students, setStudents] = useState<Enrolment[]>([]);
  const [form, setForm] = useState({ programmeId: '', batchName: '', capacity: '40' });

  const load = async () => {
    try {
      const [batchPage, programmePage] = await Promise.all([
        apiGet<SpringPage<BatchRow>>('/batches', { page: 0, size: 50 }),
        apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
      ]);
      const nextBatches = rowsOf(batchPage);
      const nextProgrammes = rowsOf(programmePage);
      setBatches(nextBatches);
      setProgrammes(nextProgrammes);
      if (!form.programmeId && nextProgrammes[0]) setForm((current) => ({ ...current, programmeId: nextProgrammes[0].id }));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const createBatch = async () => {
    try {
      await apiSend('post', '/batches', { ...form, capacity: Number(form.capacity) });
      setNotice(`${form.batchName} is ready for allocation.`);
      setOpen(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openStudents = async (batch: BatchRow) => {
    setView(batch);
    try {
      const result = await apiGet<Enrolment[]>(`/batches/${batch.id}/students`);
      setStudents(result ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={hasRole('TEACHER') ? 'My batches' : 'Batches'}
        description={hasRole('TEACHER') ? 'Batches on your timetable.' : 'Each batch holds up to 40 learners for the 30-hour programme.'}
      >
        <Link to="/batches/allocate"><Button size="sm" variant="outline"><UserCheck className="mr-2 h-4 w-4" /> Allocate & transfer</Button></Link>
        {canEdit && <Button size="sm" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Create batch</Button>}
      </PageHeader>
      <Banner error={error} notice={notice} />
      {batches.length === 0 && <p className="text-sm text-muted-foreground">No batches yet. Create one, or generate a set from Allocate.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {batches.map((batch) => (
          <Card key={batch.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{batch.batchName}</CardTitle>
                <StatusBadge status={batch.status} />
              </div>
              <CardDescription>{batch.programmeName}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">{batch.enrolledCount} enrolled • {batch.vacancy} seats free • capacity {batch.capacity}</p>
              <Button size="sm" variant="outline" onClick={() => openStudents(batch)}>View students</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create a batch</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Programme</Label>
            <Select value={form.programmeId} onValueChange={(programmeId) => setForm({ ...form, programmeId })}>
              <SelectTrigger><SelectValue placeholder="Choose a programme" /></SelectTrigger>
              <SelectContent>
                {programmes.map((programme) => <SelectItem key={programme.id} value={programme.id}>{programme.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Label>Batch name</Label>
            <Input value={form.batchName} onChange={(e) => setForm({ ...form, batchName: e.target.value })} />
            <Label>Capacity</Label>
            <Input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={createBatch} disabled={!form.programmeId || !form.batchName}>Save batch</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(view)} onOpenChange={(value) => !value && setView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{view?.batchName} students</DialogTitle></DialogHeader>
          <div className="space-y-1 text-sm">
            {students.length === 0 && <p className="text-muted-foreground">Nobody is enrolled yet. Use Allocate to place students.</p>}
            {students.map((student) => <p key={student.id}>{student.registerNumber} • {student.fullName} • {student.department}</p>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
