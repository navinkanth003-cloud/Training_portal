import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Certificate { code: string; studentName: string; registerNumber: string; programmeName: string; issuedAt?: string; attendancePercentage?: number; sessionPercentage?: number; }
interface Eligibility { eligible: boolean; reason: string; certificate?: Certificate | null; }
interface Student { id: string; fullName: string; registerNumber: string; }
interface Programme { id: string; name: string; }
interface Settings { attendanceThreshold: number; completionAttendance: number; completionSessionPercent: number; }

export const CertificatesPage: React.FC = () => {
  const { hasRole } = useAuth();
  const student = hasRole('STUDENT');
  const vendor = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const [mine, setMine] = useState<Certificate[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [studentId, setStudentId] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [check, setCheck] = useState<Eligibility | null>(null);
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState<Certificate | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        if (student) setMine(await apiGet<Certificate[]>('/certificates/mine'));
        if (vendor) {
          const [studentPage, programmePage, current] = await Promise.all([
            apiGet<SpringPage<Student>>('/students', { page: 0, size: 100 }),
            apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 }),
            apiGet<Settings>('/settings'),
          ]);
          const nextStudents = rowsOf(studentPage);
          const nextProgrammes = rowsOf(programmePage);
          setStudents(nextStudents);
          setProgrammes(nextProgrammes);
          setStudentId(nextStudents[0]?.id || '');
          setProgrammeId(nextProgrammes[0]?.id || '');
          setSettings(current);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    load();
  }, [student, vendor]);

  return (
    <div className="space-y-6">
      <PageHeader title="Certificates" description="A certificate is issued when attendance and completed sessions both meet the vendor's thresholds." />
      <Banner error={error} notice={notice} />
      {student && (
        <Card>
          <CardHeader><CardTitle>My certificates</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {mine.length === 0 && <p className="text-sm text-muted-foreground">No certificate has been issued yet.</p>}
            {mine.map((item) => (
              <div key={item.code} className="rounded border p-4">
                <p className="font-semibold">{item.programmeName}</p>
                <p className="text-sm">{item.studentName} • {item.registerNumber}</p>
                <p className="text-sm">Code {item.code} • Issued {item.issuedAt?.slice(0, 10)}</p>
                <p className="text-sm text-muted-foreground">Attendance {item.attendancePercentage}% • Sessions {item.sessionPercentage}%</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {vendor && (
        <Card>
          <CardHeader><CardTitle>Issue a certificate</CardTitle></CardHeader>
          <CardContent className="grid gap-2 max-w-lg">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{students.map((item) => <SelectItem key={item.id} value={item.id}>{item.registerNumber} • {item.fullName}</SelectItem>)}</SelectContent>
            </Select>
            <Label>Programme</Label>
            <Select value={programmeId} onValueChange={setProgrammeId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{programmes.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
            {check && <p className="text-sm">{check.reason}</p>}
            <div className="flex gap-2">
              <Button variant="outline" disabled={!studentId || !programmeId} onClick={async () => {
                try {
                  setCheck(await apiGet<Eligibility>('/certificates/eligibility', { studentId, programmeId }));
                } catch (err) {
                  setError(getErrorMessage(err));
                }
              }}>Check eligibility</Button>
              <Button disabled={!studentId || !programmeId} onClick={async () => {
                try {
                  const issued = await apiSend<Certificate>('post', '/certificates', { studentId, programmeId });
                  setNotice(`Issued ${issued.code}.`);
                  setCheck(null);
                } catch (err) {
                  setError(getErrorMessage(err));
                }
              }}>Issue</Button>
            </div>
          </CardContent>
        </Card>
      )}
      {vendor && settings && (
        <Card>
          <CardHeader><CardTitle>Completion rules</CardTitle></CardHeader>
          <CardContent className="grid gap-2 max-w-lg">
            <Label>Defaulter attendance below</Label>
            <Input value={settings.attendanceThreshold} onChange={(event) => setSettings({ ...settings, attendanceThreshold: Number(event.target.value) })} />
            <Label>Certificate attendance at least</Label>
            <Input value={settings.completionAttendance} onChange={(event) => setSettings({ ...settings, completionAttendance: Number(event.target.value) })} />
            <Label>Certificate sessions completed at least</Label>
            <Input value={settings.completionSessionPercent} onChange={(event) => setSettings({ ...settings, completionSessionPercent: Number(event.target.value) })} />
            <Button onClick={async () => {
              try {
                setSettings(await apiSend<Settings>('put', '/settings', settings));
                setNotice('Thresholds saved.');
              } catch (err) {
                setError(getErrorMessage(err));
              }
            }}>Save rules</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>Verify a code</CardTitle></CardHeader>
        <CardContent className="grid gap-2 max-w-lg">
          <Input value={code} placeholder="PTMS-XXXXXXXX" onChange={(event) => setCode(event.target.value)} />
          <Button variant="outline" disabled={!code.trim()} onClick={async () => {
            setVerified(null);
            try {
              setVerified(await apiGet<Certificate>(`/certificates/verify/${encodeURIComponent(code.trim())}`));
            } catch (err) {
              setError(getErrorMessage(err));
            }
          }}>Verify</Button>
          {verified && <p className="text-sm">{verified.studentName} • {verified.programmeName} • {verified.issuedAt?.slice(0, 10)}</p>}
        </CardContent>
      </Card>
    </div>
  );
};
