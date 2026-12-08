import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { apiGet, apiSend, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

interface Ticket { id: string; requester: string; category: string; subject: string; message: string; status: string; response?: string; }
interface Batch { id: string; batchName: string; }

export const SupportPage: React.FC = () => {
  const { hasRole } = useAuth();
  const staff = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const canAnnounce = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER']);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [category, setCategory] = useState('GENERAL');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [batchId, setBatchId] = useState('ALL');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const rows = staff ? await apiGet<Ticket[]>('/support') : await apiGet<Ticket[]>('/support/mine');
      setTickets(rows ?? []);
      if (canAnnounce) {
        const page = await apiGet<SpringPage<Batch>>('/batches', { page: 0, size: 50 });
        setBatches(rowsOf(page));
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Support" description="Ask about timetable, attendance, assignments, or login. An admin answers here." />
      <Banner error={error} notice={notice} />
      <Card>
        <CardHeader><CardTitle>New request</CardTitle></CardHeader>
        <CardContent className="grid gap-2 max-w-lg">
          <Label>Topic</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="TIMETABLE">Timetable</SelectItem>
              <SelectItem value="ATTENDANCE">Attendance</SelectItem>
              <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
              <SelectItem value="LOGIN">Login</SelectItem>
              <SelectItem value="GENERAL">General</SelectItem>
            </SelectContent>
          </Select>
          <Label>Subject</Label>
          <Input value={subject} onChange={(event) => setSubject(event.target.value)} />
          <Label>Message</Label>
          <Textarea value={message} onChange={(event) => setMessage(event.target.value)} />
          <Button disabled={!subject.trim() || !message.trim()} onClick={async () => {
            try {
              await apiSend('post', '/support', { category, subject, message });
              setSubject('');
              setMessage('');
              setNotice('Request sent.');
              await load();
            } catch (err) {
              setError(getErrorMessage(err));
            }
          }}>Send</Button>
        </CardContent>
      </Card>
      {canAnnounce && (
        <Card>
          <CardHeader><CardTitle>Batch announcement</CardTitle></CardHeader>
          <CardContent className="grid gap-2 max-w-lg">
            <Label>Batch</Label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Every active student</SelectItem>
                {batches.map((batch) => <SelectItem key={batch.id} value={batch.id}>{batch.batchName}</SelectItem>)}
              </SelectContent>
            </Select>
            <Label>Title</Label>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
            <Label>Message</Label>
            <Textarea value={announcement} onChange={(event) => setAnnouncement(event.target.value)} />
            <Button disabled={!title.trim() || !announcement.trim()} onClick={async () => {
              try {
                const count = await apiSend<number>('post', '/notifications/announce', { batchId: batchId === 'ALL' ? null : batchId, title, message: announcement });
                setNotice(`Announcement sent to ${count} students.`);
                setTitle('');
                setAnnouncement('');
              } catch (err) {
                setError(getErrorMessage(err));
              }
            }}>Send announcement</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>{staff ? 'Open requests' : 'Your requests'}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {tickets.length === 0 && <p className="text-sm text-muted-foreground">No requests yet.</p>}
          {tickets.map((ticket) => (
            <div key={ticket.id} className="rounded border p-3 text-sm space-y-1">
              <p className="font-medium">{ticket.subject} • {ticket.status}</p>
              <p className="text-muted-foreground">{ticket.requester} • {ticket.category}</p>
              <p>{ticket.message}</p>
              {ticket.response && <p>Reply: {ticket.response}</p>}
              {staff && ticket.status === 'OPEN' && (
                <Button size="sm" variant="outline" onClick={async () => {
                  const response = window.prompt('Reply');
                  if (!response) return;
                  try {
                    await apiSend('put', `/support/${ticket.id}/respond`, { response, status: 'ANSWERED' });
                    setNotice('Reply saved.');
                    await load();
                  } catch (err) {
                    setError(getErrorMessage(err));
                  }
                }}>Reply</Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
