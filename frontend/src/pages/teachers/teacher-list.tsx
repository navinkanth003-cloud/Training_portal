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
import { apiClient } from '@/lib/axios';
import { RemoteImage } from '@/components/shared/voice-recorder';
import { useAuth } from '@/hooks/use-auth';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

interface Certification {
  id?: string;
  title: string;
  issuer?: string;
  issuedOn?: string;
  hasFile?: boolean;
  fileName?: string;
}

interface TeacherRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  specialization?: string;
  experienceYears?: number;
  qualification?: string;
  status: string;
  certifications?: Certification[];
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
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', qualification: '', experienceYears: '1', specialization: '', certifications: [{ title: '', issuer: '', issuedOn: '', file: null as File | null }] });
  const [profile, setProfile] = useState<TeacherRow | null>(null);
  const [extraCert, setExtraCert] = useState({ title: '', issuer: '', issuedOn: '', file: null as File | null });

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
      await apiSend('post', '/teachers', {
        ...form,
        experienceYears: Number(form.experienceYears),
        certifications: await Promise.all(form.certifications
          .filter((item) => item.title.trim())
          .map(async (item) => ({
            title: item.title.trim(),
            issuer: item.issuer.trim() || undefined,
            issuedOn: item.issuedOn || undefined,
            fileName: item.file?.name,
            fileBase64: item.file ? await fileToBase64(item.file) : undefined,
          }))),
      });
      setNotice(`${form.fullName} can sign in with Teacher@123.`);
      setOpen(false);
      setForm({ fullName: '', email: '', phone: '', qualification: '', experienceYears: '1', specialization: '', certifications: [{ title: '', issuer: '', issuedOn: '', file: null }] });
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
      <PageHeader title="Trainers">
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
                <TableHead>Certifications</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && <TableRow><TableCell colSpan={7}>No trainers yet.</TableCell></TableRow>}
              {rows.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium">{teacher.fullName}</TableCell>
                  <TableCell className="text-xs">{teacher.email}</TableCell>
                  <TableCell className="text-xs">{teacher.specialization}</TableCell>
                  <TableCell className="text-xs">{teacher.experienceYears ?? 0} years</TableCell>
                  <TableCell className="text-xs">{teacher.certifications?.length ?? 0}</TableCell>
                  <TableCell><StatusBadge status={teacher.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" className="mr-2 h-8 text-xs" onClick={async () => {
                      try {
                        setProfile(await apiGet<TeacherRow>(`/teachers/${teacher.id}`));
                        setExtraCert({ title: '', issuer: '', issuedOn: '', file: null });
                      } catch (err) {
                        setError(getErrorMessage(err));
                      }
                    }}>View profile</Button>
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
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden">
          <DialogHeader className="shrink-0 pr-8"><DialogTitle>Add trainer</DialogTitle></DialogHeader>
          <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto">
            <Label>Full name</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Label>Qualification</Label><Input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            <Label>Experience years</Label><Input value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            <Label>Specialisation</Label><Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            <p className="text-sm font-medium">Certifications</p>
            {form.certifications.map((item, index) => (
              <div key={index} className="grid gap-2 rounded-md border p-3">
                <Label>Name</Label>
                <Input value={item.title} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((row, rowIndex) => rowIndex === index ? { ...row, title: event.target.value } : row) })} />
                <Label>Issued by</Label>
                <Input value={item.issuer} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((row, rowIndex) => rowIndex === index ? { ...row, issuer: event.target.value } : row) })} />
                <Label>Issued on</Label>
                <Input type="date" value={item.issuedOn} onChange={(event) => setForm({ ...form, certifications: form.certifications.map((row, rowIndex) => rowIndex === index ? { ...row, issuedOn: event.target.value } : row) })} />
                <Label>Certificate file</Label>
                <p className="text-xs text-muted-foreground">PDF, Word, or an image. Up to 16 MB.</p>
                <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,application/pdf,image/*" onChange={(event) => setForm({ ...form, certifications: form.certifications.map((row, rowIndex) => rowIndex === index ? { ...row, file: event.target.files?.[0] ?? null } : row) })} />
                {item.file && <p className="break-words text-xs text-muted-foreground">{item.file.name}</p>}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => setForm({ ...form, certifications: [...form.certifications, { title: '', issuer: '', issuedOn: '', file: null }] })}>Add another certification</Button>
          </div>
          <DialogFooter className="shrink-0"><Button onClick={createTeacher}>Save trainer</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(profile)} onOpenChange={(value) => !value && setProfile(null)}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden">
          <DialogHeader className="shrink-0 pr-8"><DialogTitle className="break-words">{profile?.fullName}</DialogTitle></DialogHeader>
          {profile && (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto text-sm">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="break-words">{profile.email}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Phone</dt><dd className="break-words">{profile.phone || '—'}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Qualification</dt><dd className="break-words">{profile.qualification || '—'}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Experience</dt><dd>{profile.experienceYears ?? 0} years</dd></div>
                <div><dt className="text-xs text-muted-foreground">Specialisation</dt><dd className="break-words">{profile.specialization || '—'}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Status</dt><dd><StatusBadge status={profile.status} /></dd></div>
              </dl>
              <div className="space-y-2">
                <p className="font-medium">Certifications</p>
                {(profile.certifications || []).length === 0 && <p className="text-muted-foreground">No certifications recorded.</p>}
                {(profile.certifications || []).map((item) => (
                  <div key={item.id || item.title} className="space-y-2 rounded-md border p-3">
                    <p className="break-words font-medium">{item.title}</p>
                    <p className="break-words text-muted-foreground">{item.issuer || 'Issuer not recorded'}</p>
                    <p className="text-muted-foreground">{item.issuedOn || 'Date not recorded'}</p>
                    {item.hasFile && item.id && /\.(png|jpe?g|gif|webp)$/i.test(item.fileName || '') && (
                      <RemoteImage url={`/teachers/${profile.id}/certifications/${item.id}/file`} alt={item.title} />
                    )}
                    {item.hasFile && item.id && !/\.(png|jpe?g|gif|webp)$/i.test(item.fileName || '') && (
                      <Button type="button" variant="outline" onClick={async () => {
                        try {
                          const response = await apiClient.get(`/teachers/${profile.id}/certifications/${item.id}/file`, { responseType: 'blob' });
                          const objectUrl = URL.createObjectURL(response.data);
                          const opened = window.open(objectUrl, '_blank', 'noopener');
                          if (!opened) {
                            const link = document.createElement('a');
                            link.href = objectUrl;
                            link.download = item.fileName || 'certificate';
                            link.click();
                          }
                        } catch (err) {
                          setError(getErrorMessage(err));
                        }
                      }}>Open certificate</Button>
                    )}
                  </div>
                ))}
              </div>
              {canAdd && (
                <div className="grid gap-2 rounded-md border p-3">
                  <p className="font-medium">Add a certification</p>
                  <Label>Name</Label>
                  <Input value={extraCert.title} onChange={(event) => setExtraCert({ ...extraCert, title: event.target.value })} />
                  <Label>Issued by</Label>
                  <Input value={extraCert.issuer} onChange={(event) => setExtraCert({ ...extraCert, issuer: event.target.value })} />
                  <Label>Issued on</Label>
                  <Input type="date" value={extraCert.issuedOn} onChange={(event) => setExtraCert({ ...extraCert, issuedOn: event.target.value })} />
                  <Label>Certificate file</Label>
                  <p className="text-xs text-muted-foreground">PDF, Word, or an image. Up to 16 MB.</p>
                  <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,application/pdf,image/*" onChange={(event) => setExtraCert({ ...extraCert, file: event.target.files?.[0] ?? null })} />
                  {extraCert.file && <p className="break-words text-xs text-muted-foreground">{extraCert.file.name}</p>}
                  <Button type="button" variant="outline" disabled={!extraCert.title.trim()} onClick={async () => {
                    try {
                      await apiSend('post', `/teachers/${profile.id}/certifications`, {
                        title: extraCert.title.trim(),
                        issuer: extraCert.issuer.trim() || undefined,
                        issuedOn: extraCert.issuedOn || undefined,
                        fileName: extraCert.file?.name,
                        fileBase64: extraCert.file ? await fileToBase64(extraCert.file) : undefined,
                      });
                      setProfile(await apiGet<TeacherRow>(`/teachers/${profile.id}`));
                      setExtraCert({ title: '', issuer: '', issuedOn: '', file: null });
                      await load();
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}>Save certification</Button>
                </div>
              )}
            </div>
          )}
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
