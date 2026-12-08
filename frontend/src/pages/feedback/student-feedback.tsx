import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Banner } from '@/components/shared/banner';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';

interface SessionRow { id: string; sessionDate: string; moduleTitle?: string; batchName?: string; status: string; teachers?: { teacherName: string }[]; }
interface FeedbackRow { id: string; sessionId: string; rating: number; comments?: string; createdAt?: string; }

export const StudentFeedback: React.FC = () => {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [mine, setMine] = useState<FeedbackRow[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [rating, setRating] = useState('5');
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const profile = await apiGet<{ batchId?: string }>('/students/me');
      const [timetable, feedback] = await Promise.all([
        apiGet<SessionRow[]>('/timetable', profile.batchId ? { batchId: profile.batchId } : undefined),
        apiGet<FeedbackRow[]>('/feedback/mine'),
      ]);
      const sent = new Set((feedback ?? []).map((item) => item.sessionId));
      const rateable = (timetable ?? []).filter((item) => item.status !== 'CANCELLED' && item.status !== 'POSTPONED' && !sent.has(item.id));
      setSessions(rateable);
      setSessionId(rateable[0]?.id || '');
      setMine(feedback ?? []);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async () => {
    setNotice('');
    try {
      await apiSend('post', '/feedback', { sessionId, rating: Number(rating), trainerRating: Number(rating), comments, isAnonymous: false });
      setNotice('Feedback saved. Thank you.');
      setComments('');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Trainer feedback" description="Choose one of your classes and rate the trainer who handles it. That trainer sees the rating and comment on their login." />
      <Banner error={error} notice={notice} />
      {loading && <p className="text-sm text-muted-foreground">Loading sessions…</p>}
      <Card>
        <CardHeader><CardTitle>Send feedback</CardTitle></CardHeader>
        <CardContent className="grid gap-3 max-w-lg">
          {sessions.length === 0 && !loading && <p className="text-sm text-muted-foreground">There is no class left to rate. A class appears here once it is on your timetable, and it leaves this list after you send feedback.</p>}
          {sessions.length > 0 && (
            <>
              <Label>Session</Label>
              <Select value={sessionId} onValueChange={setSessionId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {sessions.map((session) => {
                    const trainers = (session.teachers ?? []).map((teacher) => teacher.teacherName).filter(Boolean).join(', ');
                    return <SelectItem key={session.id} value={session.id}>{session.sessionDate} • {session.moduleTitle || session.batchName}{trainers ? ` • ${trainers}` : ''}</SelectItem>;
                  })}
                </SelectContent>
              </Select>
              <Label>Rating for this trainer</Label>
              <Select value={rating} onValueChange={setRating}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['5', '4', '3', '2', '1'].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
                </SelectContent>
              </Select>
              <Label>Comments</Label>
              <Textarea value={comments} onChange={(event) => setComments(event.target.value)} />
              <Button disabled={!sessionId} onClick={submit}>Send feedback</Button>
            </>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>What you already sent</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {mine.length === 0 && <p className="text-sm text-muted-foreground">You have not sent feedback yet.</p>}
          {mine.map((item) => (
            <p key={item.id} className="text-sm">{item.rating}/5{item.comments ? ` • ${item.comments}` : ''}</p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
