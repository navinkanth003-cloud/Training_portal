import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { Link } from 'react-router-dom';
import { Upload, Search, Plus } from 'lucide-react';
import { apiGet, apiSend, DEFAULT_COLLEGE_ID, getErrorMessage, rowsOf, SpringPage, totalOf } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface StudentRow {
  id: string;
  registerNumber: string;
  fullName: string;
  email: string;
  phone?: string;
  department?: string;
  yearOfStudy?: number;
  section?: string;
  batchName?: string;
  status: string;
  userId?: string;
}

export const StudentListPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const canEdit = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<StudentRow | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [notes, setNotes] = useState<{ id: string; body: string; authorName: string; createdAt?: string }[]>([]);
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ registerNumber: '', fullName: '', email: '', phone: '', department: 'CSE', yearOfStudy: '3', section: 'A' });

  const load = async () => {
    try {
      if (hasRole('TEACHER')) {
        const roster = await apiGet<StudentRow[]>('/teachers/me/students');
        const filtered = (roster ?? []).filter((student) => {
          const query = search.trim().toLowerCase();
          const matchesQuery = !query || `${student.fullName} ${student.registerNumber} ${student.email}`.toLowerCase().includes(query);
          const matchesDepartment = department === 'ALL' || student.department === department;
          return matchesQuery && matchesDepartment;
        });
        setRows(filtered);
        setTotal(filtered.length);
        setError('');
        return;
      }
      const page = await apiGet<SpringPage<StudentRow>>('/students', {
        page: 0,
        size: 50,
        search: search || undefined,
        department: department === 'ALL' ? undefined : department,
      });
      setRows(rowsOf(page));
      setTotal(totalOf(page));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, [department]);

  const createStudent = async () => {
    setNotice('');
    try {
      await apiSend('post', '/students', {
        collegeId: user?.collegeId || DEFAULT_COLLEGE_ID,
        ...form,
        yearOfStudy: Number(form.yearOfStudy),
      });
      setNotice(`${form.fullName} can sign in with Student@123.`);
      setOpen(false);
      setForm({ registerNumber: '', fullName: '', email: '', phone: '', department: 'CSE', yearOfStudy: '3', section: 'A' });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const viewStudent = async (student: StudentRow) => {
    setSelected(student);
    setSummary('Loading attendance...');
    try {
      const [result, staffNotes] = await Promise.all([
        apiGet<{ attendancePercentage: number; attendedSessions: number; totalSessions: number }>(`/attendance/students/${student.id}/summary`),
        apiGet<{ id: string; body: string; authorName: string; createdAt?: string }[]>(`/students/${student.id}/notes`),
      ]);
      setNotes(staffNotes ?? []);
      setNote('');
      setSummary(`${result.attendancePercentage?.toFixed?.(1) ?? result.attendancePercentage}% attendance (${result.attendedSessions} of ${result.totalSessions} sessions).`);
    } catch (err) {
      setSummary(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Students">
        {canEdit && (
          <Link to="/students/import">
            <Button variant="outline" size="sm"><Upload className="mr-2 h-4 w-4" /> Bulk Import (Excel/CSV)</Button>
          </Link>
        )}
        {canEdit && (
          <Button size="sm" onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Student</Button>
        )}
      </PageHeader>
      <Banner error={error} notice={notice} />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Name, register number, or email" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} className="pl-9" aria-label="Search students" />
            </div>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Department"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All departments</SelectItem>
                <SelectItem value="CSE">CSE</SelectItem>
                <SelectItem value="ECE">ECE</SelectItem>
                <SelectItem value="IT">IT</SelectItem>
                <SelectItem value="MECH">MECH</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={load}>Search</Button>
            <span className="text-xs font-medium text-muted-foreground lg:ml-auto">Showing {rows.length} of {total}</span>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Register No.</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>College Email</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={8} className="text-sm text-muted-foreground">No students match this search.</TableCell></TableRow>}
                {rows.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-mono text-xs font-semibold">{student.registerNumber}</TableCell>
                    <TableCell className="font-medium text-sm">{student.fullName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{student.email}</TableCell>
                    <TableCell className="text-xs">{student.department}</TableCell>
                    <TableCell className="text-xs">Year {student.yearOfStudy}</TableCell>
                    <TableCell className="text-xs font-semibold">{student.batchName || 'Unassigned'}</TableCell>
                    <TableCell><StatusBadge status={student.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => viewStudent(student)}>View</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add student</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <Label>Register number</Label>
            <Input value={form.registerNumber} onChange={(e) => setForm({ ...form, registerNumber: e.target.value })} />
            <Label>Full name</Label>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Label>Phone</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Label>Department</Label>
            <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Year</Label><Input value={form.yearOfStudy} onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })} /></div>
              <div><Label>Section</Label><Input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter><Button onClick={createStudent}>Save student</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selected)} onOpenChange={(value) => !value && setSelected(null)}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden">
          <DialogHeader className="shrink-0 pr-8"><DialogTitle className="break-words">{selected?.fullName}</DialogTitle></DialogHeader>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto text-sm">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div><dt className="text-xs text-muted-foreground">Register number</dt><dd className="break-words">{selected?.registerNumber}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="break-words">{selected?.email}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Department</dt><dd className="break-words">{selected?.department || '—'}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Year</dt><dd>{selected?.yearOfStudy || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Batch</dt><dd className="break-words">{selected?.batchName || 'No batch yet'}</dd></div>
            </dl>
            {summary && <p className="break-words text-muted-foreground">{summary}</p>}
            <div className="space-y-2">
              <p className="font-medium">Staff notes</p>
              <p className="text-muted-foreground">Students cannot see these notes.</p>
              {notes.length === 0 && <p className="text-muted-foreground">No note yet.</p>}
              {notes.map((item) => (
                <div key={item.id} className="rounded-md border p-3">
                  <p className="whitespace-pre-wrap break-words">{item.body}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">{item.authorName}</p>
                </div>
              ))}
              <Textarea value={note} placeholder="Private note for staff" onChange={(event) => setNote(event.target.value)} />
            </div>
          </div>
          <DialogFooter className="shrink-0 flex-col gap-2 sm:flex-col sm:space-x-0">
            <Button className="w-full" variant="outline" disabled={!selected || !note.trim()} onClick={async () => {
              if (!selected) return;
              try {
                const saved = await apiSend<{ id: string; body: string; authorName: string; createdAt?: string }>('post', `/students/${selected.id}/notes`, { body: note });
                setNotes((current) => [saved, ...current]);
                setNote('');
              } catch (err) {
                setSummary(getErrorMessage(err));
              }
            }}>Save note</Button>
            <Link to="/attendance" className="w-full"><Button variant="outline" className="w-full">Open attendance</Button></Link>
            {hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']) && selected?.userId && (
              <Button onClick={async () => {
                try {
                  const password = await apiSend<string>('post', `/users/${selected.userId}/temporary-password`);
                  setNotice(`Temporary password for ${selected.email}: ${password}. Share it once and ask them to change it.`);
                  setSelected(null);
                } catch (err) {
                  setSummary(getErrorMessage(err));
                }
              }} className="w-full">Issue temporary password</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
