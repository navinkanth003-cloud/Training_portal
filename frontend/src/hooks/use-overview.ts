import { useCallback, useEffect, useState } from 'react';
import { apiGet, getErrorMessage, rowsOf, SpringPage, totalOf } from '@/lib/api';

export interface BatchRow {
  id: string;
  batchName: string;
  capacity: number;
  enrolledCount: number;
  vacancy: number;
  status: string;
  programmeName?: string;
}

export interface SessionRow {
  id: string;
  batchId: string;
  batchName: string;
  moduleTitle?: string;
  dayNumber?: number;
  roomName?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: string;
  notes?: string;
  teachers?: { id: string; teacherId: string; teacherName: string }[];
}

export function useOverview() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [students, setStudents] = useState(0);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [attendanceRate, setAttendanceRate] = useState('—');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [studentPage, batchPage, sessionRows, report] = await Promise.all([
        apiGet<SpringPage<unknown>>('/students', { page: 0, size: 1 }),
        apiGet<SpringPage<BatchRow>>('/batches', { page: 0, size: 20 }),
        apiGet<SessionRow[]>('/timetable'),
        apiGet<{ overallAttendanceRate?: number }>('/reports/attendance').catch(() => null),
      ]);
      setStudents(totalOf(studentPage));
      setBatches(rowsOf(batchPage));
      setSessions(sessionRows ?? []);
      setAttendanceRate(
        report?.overallAttendanceRate != null ? `${Number(report.overallAttendanceRate).toFixed(1)}%` : '—'
      );
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { loading, error, students, batches, sessions, attendanceRate, reload };
}
