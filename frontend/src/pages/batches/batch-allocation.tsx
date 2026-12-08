import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Banner } from '@/components/shared/banner';
import { Layers, ArrowRightLeft } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Programme { id: string; name: string; }
interface BatchRow { id: string; batchName: string; }
interface StudentRow { id: string; fullName: string; registerNumber: string; }

export const BatchAllocationPage: React.FC = () => {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [programmeId, setProgrammeId] = useState('');
  const [count, setCount] = useState('2');
  const [capacity, setCapacity] = useState('40');
  const [studentId, setStudentId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [allocateIds, setAllocateIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const [programmePage, batchPage, studentPage] = await Promise.all([
        apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
        apiGet<SpringPage<BatchRow>>('/batches', { page: 0, size: 50 }),
        apiGet<SpringPage<StudentRow>>('/students', { page: 0, size: 100 }),
      ]);
      const nextProgrammes = rowsOf(programmePage);
      const nextBatches = rowsOf(batchPage);
      const nextStudents = rowsOf(studentPage);
      setProgrammes(nextProgrammes);
      setBatches(nextBatches);
      setStudents(nextStudents);
      if (!programmeId && nextProgrammes[0]) setProgrammeId(nextProgrammes[0].id);
      if (!batchId && nextBatches[0]) setBatchId(nextBatches[0].id);
      if (!studentId && nextStudents[0]) setStudentId(nextStudents[0].id);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const generate = async () => {
    setNotice('');
    try {
      const created = await apiSend<BatchRow[]>('post', '/batches/generate', {
        programmeId,
        numberOfBatches: Number(count),
        capacityPerBatch: Number(capacity),
        namingPrefix: 'Batch',
      });
      setNotice(`Created ${created?.length ?? 0} batches.`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const transfer = async () => {
    setNotice('');
    try {
      await apiSend('post', '/batches/transfer', { studentId, newBatchId: batchId, reason: 'Moved from the allocation screen' });
      setNotice('Student transferred.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const allocate = async () => {
    if (allocateIds.length === 0) {
      setError('Select at least one student to allocate.');
      return;
    }
    setNotice('');
    try {
      await apiSend('post', '/batches/allocate', { batchId, studentIds: allocateIds });
      setNotice('Selected students are now enrolled.');
      setAllocateIds([]);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggle = (id: string) => {
    setAllocateIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Batch allocation and transfers" description="Generate batches, place students, or move someone to another batch." />
      <Banner error={error} notice={notice} />
      {!canEdit && <p className="text-sm text-muted-foreground">Your role can review batches. Creating and moving students is available to the admin.</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Generate batches</CardTitle>
            <CardDescription>Creates the next set of batches for a programme.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label>Programme</Label>
            <Select value={programmeId} onValueChange={setProgrammeId}>
              <SelectTrigger><SelectValue placeholder="Choose programme" /></SelectTrigger>
              <SelectContent>{programmes.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
            <Label>How many</Label>
            <Input value={count} onChange={(e) => setCount(e.target.value)} />
            <Label>Capacity each</Label>
            <Input value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            <Button className="w-full" disabled={!canEdit || !programmeId} onClick={generate}><Layers className="mr-2 h-4 w-4" /> Generate</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transfer a student</CardTitle>
            <CardDescription>The previous enrolment is closed and a new one is opened.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger><SelectValue placeholder="Choose student" /></SelectTrigger>
              <SelectContent>{students.map((item) => <SelectItem key={item.id} value={item.id}>{item.registerNumber} • {item.fullName}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Target batch</Label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger><SelectValue placeholder="Choose batch" /></SelectTrigger>
              <SelectContent>{batches.map((item) => <SelectItem key={item.id} value={item.id}>{item.batchName}</SelectItem>)}</SelectContent>
            </Select>
            <Button className="w-full" disabled={!canEdit || !studentId || !batchId} onClick={transfer}><ArrowRightLeft className="mr-2 h-4 w-4" /> Transfer</Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Allocate selected students</CardTitle>
          <CardDescription>Places the ticked students into the target batch chosen above.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {students.map((student) => (
              <label key={student.id} className="flex items-center gap-2 rounded border p-2 text-sm">
                <input type="checkbox" checked={allocateIds.includes(student.id)} onChange={() => toggle(student.id)} />
                {student.registerNumber} • {student.fullName}
              </label>
            ))}
          </div>
          <Button disabled={!canEdit} onClick={allocate}>Allocate {allocateIds.length} students</Button>
        </CardContent>
      </Card>
    </div>
  );
};
