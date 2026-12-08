import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { Plus, Calendar } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface TeacherRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  specialization?: string;
  experienceYears?: number;
  qualification?: string;
  status: string;
}

interface Slot {
  id: string;
  availableDate: string;
  startTime: string;
  endTime: string;
  status: string;
}

export const TeacherListPage: React.FC = () => {
  const { hasRole } = useAuth();
  const canAdd = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const isTeacher = hasRole('TEACHER');
  const [myTeacherId, setMyTeacherId] = useState('');
  const [rows, setRows] = useState<TeacherRow[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [scheduleFor, setScheduleFor] = useState<TeacherRow | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotDate, setSlotDate] = useState('');
  const [slotStart, setSlotStart] = useState('09:00');
  const [slotEnd, setSlotEnd] = useState('17:00');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', qualification: '', experienceYears: '1', specialization: '' });

  const load = async () => {
    try {
      const page = await apiGet<SpringPage<TeacherRow>>('/teachers', { page: 0, size: 50 });
      setRows(rowsOf(page));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
    if (isTeacher) {
      apiGet<{ id: string }>('/teachers/me').then((me) => setMyTeacherId(me.id)).catch(() => setMyTeacherId(''));
    }
  }, [isTeacher]);

  const createTeacher = async () => {
    try {
      await apiSend('post', '/teachers', { ...form, experienceYears: Number(form.experienceYears) });
      setNotice(`${form.fullName} can sign in with Teacher@123.`);
      setOpen(false);
      setForm({ fullName: '', email: '', phone: '', qualification: '', experienceYears: '1', specialization: '' });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openSchedule = async (teacher: TeacherRow) => {
    setScheduleFor(teacher);
    try {
      const result = await apiGet<Slot[]>(`/teachers/${teacher.id}/availability`);
      setSlots(result ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const slotInvalid = !slotDate || !slotStart || !slotEnd || slotEnd <= slotStart;

  const addSlot = async () => {
    if (!scheduleFor || slotInvalid) return;
    try {
      await apiSend('post', `/teachers/${scheduleFor.id}/availability`, {
        availableDate: slotDate,
        startTime: slotStart,
        endTime: slotEnd,
        status: 'AVAILABLE',
      });
      setNotice(`Availability saved for ${scheduleFor.fullName}: ${slotDate} ${slotStart}–${slotEnd}`);
      await openSchedule(scheduleFor);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Trainers" description="People who deliver the communication skills sessions.">
        {canAdd && <Button size="sm" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Trainer</Button>}
      </PageHeader>
      <Banner error={error} notice={notice} />
      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Specialisation</TableHead>
                <TableHead>Experience</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && <TableRow><TableCell colSpan={6}>No trainers yet.</TableCell></TableRow>}
              {rows.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium">{teacher.fullName}</TableCell>
                  <TableCell className="text-xs">{teacher.email}</TableCell>
                  <TableCell className="text-xs">{teacher.specialization}</TableCell>
                  <TableCell className="text-xs">{teacher.experienceYears ?? 0} years</TableCell>
                  <TableCell><StatusBadge status={teacher.status} /></TableCell>
                  <TableCell className="text-right">
                    {(!isTeacher || teacher.id === myTeacherId) && (
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => openSchedule(teacher)}>
                        <Calendar className="mr-1 h-3 w-3" /> Schedule
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add trainer</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Full name</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Label>Qualification</Label><Input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            <Label>Experience years</Label><Input value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            <Label>Specialisation</Label><Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={createTeacher}>Save trainer</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(scheduleFor)} onOpenChange={(value) => !value && setScheduleFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Availability for {scheduleFor?.fullName}</DialogTitle></DialogHeader>
          <div className="space-y-2 text-sm">
            {slots.length === 0 && <p className="text-muted-foreground">No availability recorded yet.</p>}
            {slots.map((slot) => <p key={slot.id}>{slot.availableDate} • {slot.startTime?.slice(0, 5)}–{slot.endTime?.slice(0, 5)} • {slot.status}</p>)}
            <Label>Date</Label>
            <Input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start time</Label>
                <Input type="time" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} />
              </div>
              <div>
                <Label>End time</Label>
                <Input type="time" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} />
              </div>
            </div>
            {slotDate && slotEnd <= slotStart && <p className="text-destructive">End time must be after the start time.</p>}
          </div>
          <DialogFooter><Button onClick={addSlot} disabled={slotInvalid}>Save availability</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
