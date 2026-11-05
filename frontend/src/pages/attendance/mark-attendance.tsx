import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, UserCheck, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

export const MarkAttendancePage: React.FC = () => {
  const [success, setSuccess] = useState<string | null>(null);

  // Initial 10 sample students representing a batch
  const [records, setRecords] = useState([
    { id: '1', regNo: 'REG2026001', name: 'Aarav Sharma', dept: 'CSE', status: 'PRESENT' },
    { id: '2', regNo: 'REG2026002', name: 'Ananya Verma', dept: 'ECE', status: 'PRESENT' },
    { id: '3', regNo: 'REG2026003', name: 'Rohan Patel', dept: 'MECH', status: 'PRESENT' },
    { id: '4', regNo: 'REG2026004', name: 'Priya Nair', dept: 'IT', status: 'PRESENT' },
    { id: '5', regNo: 'REG2026005', name: 'Vikram Singh', dept: 'CIVIL', status: 'LATE' },
    { id: '6', regNo: 'REG2026006', name: 'Sneha Rao', dept: 'CSE', status: 'PRESENT' },
    { id: '7', regNo: 'REG2026007', name: 'Kunal Ghosh', dept: 'ECE', status: 'ABSENT' },
    { id: '8', regNo: 'REG2026008', name: 'Tanvi Joshi', dept: 'IT', status: 'PRESENT' },
  ]);

  const setStatus = (id: string, newStatus: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
  };

  const markAllPresent = () => {
    setRecords((prev) => prev.map((r) => ({ ...r, status: 'PRESENT' })));
  };

  const handleSubmit = () => {
    setSuccess('Attendance successfully recorded and locked for Session #1 (Batch A).');
  };

  const presentCount = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const pct = Math.round((presentCount / records.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Session Attendance Marking"
        description="Mark and submit session-wise attendance for assigned batches."
      >
        <Button variant="outline" size="sm" onClick={markAllPresent}>
          <UserCheck className="mr-2 h-4 w-4" /> Mark All Present
        </Button>
        <Button size="sm" onClick={handleSubmit}>
          <Save className="mr-2 h-4 w-4" /> Save & Submit Attendance
        </Button>
      </PageHeader>

      {success && (
        <Alert className="border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Session Details Header */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 gap-2">
          <div>
            <CardTitle className="text-base font-bold">
              Batch A — Day 4: Speaking Skills and Pronunciation
            </CardTitle>
            <CardDescription className="text-xs">
              Training Hall 101 • 09:00 AM – 12:00 PM • Trainer: Dr. Sarah Smith
            </CardDescription>
          </div>
          <div className="text-right">
            <span className="text-xs text-muted-foreground font-medium">Session Attendance Rate:</span>
            <div className="text-lg font-bold text-primary">{pct}% ({presentCount}/{records.length})</div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Register No.</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-center">Status Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-semibold">{r.regNo}</TableCell>
                    <TableCell className="font-medium text-sm">{r.name}</TableCell>
                    <TableCell className="text-xs">{r.dept}</TableCell>
                    <TableCell>
                      <div className="flex justify-center gap-1.5">
                        {['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].map((st) => (
                          <Button
                            key={st}
                            type="button"
                            size="sm"
                            variant={r.status === st ? 'default' : 'outline'}
                            onClick={() => setStatus(r.id, st)}
                            className={cn(
                              'text-xs h-7 px-2.5',
                              r.status === st && st === 'PRESENT' && 'bg-emerald-600 hover:bg-emerald-700 text-white',
                              r.status === st && st === 'ABSENT' && 'bg-rose-600 hover:bg-rose-700 text-white',
                              r.status === st && st === 'LATE' && 'bg-amber-600 hover:bg-amber-700 text-white',
                              r.status === st && st === 'EXCUSED' && 'bg-blue-600 hover:bg-blue-700 text-white'
                            )}
                          >
                            {st}
                          </Button>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
