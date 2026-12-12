import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/status-badge';
import { Banner } from '@/components/shared/banner';
import { apiDownload, apiGet, getErrorMessage } from '@/lib/api';
import { apiClient } from '@/lib/axios';
import { RemoteAudio, VoiceRecorder } from '@/components/shared/voice-recorder';

interface Submission {
  id: string;
  content?: string;
  fileName?: string;
  audioName?: string;
  status: string;
  marks?: number;
  teacherComments?: string;
  submittedAt?: string;
}
interface Assignment {
  id: string;
  title: string;
  description?: string;
  instructions?: string;
  dueAt?: string;
  status: string;
  allowResubmission?: boolean;
  hasPromptAudio?: boolean;
  responseType?: string;
}
interface Mine { assignment: Assignment; submission?: Submission | null; }

export const StudentAssignments: React.FC = () => {
  const [rows, setRows] = useState<Mine[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { content: string; file?: File; audio?: File | null }>>({});
  const [filter, setFilter] = useState('ALL');

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiGet<Mine[]>('/assignments/mine');
      setRows(data ?? []);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (assignmentId: string, asDraft: boolean) => {
    const draft = drafts[assignmentId] ?? { content: '' };
    setNotice('');
    try {
      const body = new FormData();
      body.append('assignmentId', assignmentId);
      body.append('content', draft.content);
      body.append('draft', String(asDraft));
      if (draft.file) body.append('file', draft.file);
      if (draft.audio) body.append('audio', draft.audio);
      await apiClient.post('/assignments/submit-file', body);
      setNotice(asDraft ? 'Draft saved. Submit it when you are ready.' : 'Submission saved. Your trainer can evaluate it now.');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My assignments" description="Work published for your batch. Save a draft, attach a PDF or DOCX, then submit. After the trainer evaluates, the marks stay on this page under EVALUATED and are also listed in My progress." />
      <Banner error={error} notice={notice} />
      <div className="flex flex-wrap gap-2">
        {['ALL', 'PENDING', 'DRAFT', 'SUBMITTED', 'EVALUATED'].map((value) => (
          <Button key={value} size="sm" variant={filter === value ? 'default' : 'outline'} onClick={() => setFilter(value)}>{value}</Button>
        ))}
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading assignments…</p>}
      {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground">No assignment has been published for your batch.</p>}
      {rows.filter(({ assignment, submission }) => {
        const status = submission?.status || 'PENDING';
        const overdue = assignment.dueAt && new Date(assignment.dueAt).getTime() < Date.now() && status !== 'SUBMITTED' && status !== 'EVALUATED';
        if (filter === 'ALL') return true;
        if (filter === 'PENDING') return !submission || overdue;
        return status === filter;
      }).map(({ assignment, submission }) => {
        const locked = Boolean(submission) && submission?.status !== 'DRAFT';
        const spoken = assignment.responseType === 'SPEAK';
        const draft = drafts[assignment.id] ?? { content: submission?.content || '' };
        return (
          <Card key={assignment.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{assignment.title}</CardTitle>
                <StatusBadge status={submission?.status || assignment.status} />
              </div>
              <CardDescription>
                {assignment.description || 'No description.'}
                {assignment.dueAt ? ` Due ${assignment.dueAt.replace('T', ' ').slice(0, 16)}.` : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {assignment.instructions && <p className="text-sm">{assignment.instructions}</p>}
              {assignment.hasPromptAudio && (
                <div className="grid gap-1">
                  <p className="text-sm font-medium">Trainer recording</p>
                  <RemoteAudio url={`/assignments/${assignment.id}/prompt-audio`} />
                </div>
              )}
              {submission?.audioName && (
                <div className="grid gap-1">
                  <p className="text-sm font-medium">Your recording</p>
                  <RemoteAudio url={`/assignments/submissions/${submission.id}/audio`} />
                </div>
              )}
              {submission?.status === 'EVALUATED' && (
                <p className="text-sm">Marks: {submission.marks ?? '—'}{submission.teacherComments ? ` • ${submission.teacherComments}` : ''}</p>
              )}
              {submission?.status === 'SUBMITTED' && <p className="text-sm text-muted-foreground">Submitted {submission.submittedAt?.replace('T', ' ').slice(0, 16)}. Waiting for the trainer to evaluate.</p>}
              {submission?.status === 'DRAFT' && <p className="text-sm text-muted-foreground">Draft saved. It is not visible for scoring until you submit it.</p>}
              {submission?.fileName && (
                <Button size="sm" variant="outline" onClick={() => apiDownload(`/assignments/submissions/${submission.id}/file`, submission.fileName || 'submission')}>
                  Download {submission.fileName}
                </Button>
              )}
              <div className="grid gap-2">
                {locked ? (
                  <p className="text-sm text-muted-foreground">Submitted. This assignment cannot be sent again.</p>
                ) : (
                <>
                {spoken ? (
                  <VoiceRecorder
                    label="Record your voice or upload an audio file"
                    disabled={locked}
                    onRecorded={(file) => setDrafts({ ...drafts, [assignment.id]: { ...draft, audio: file } })}
                  />
                ) : (
                  <>
                    <Label>Your response</Label>
                    <Textarea
                      value={draft.content}
                      disabled={locked}
                      onChange={(event) => setDrafts({ ...drafts, [assignment.id]: { ...draft, content: event.target.value } })}
                    />
                    <Label>File (PDF, DOCX, PNG, JPG, or TXT, up to 16 MB)</Label>
                    <Input
                      type="file"
                      disabled={locked}
                      accept=".pdf,.docx,.png,.jpg,.jpeg,.txt"
                      onChange={(event) => setDrafts({ ...drafts, [assignment.id]: { ...draft, file: event.target.files?.[0] } })}
                    />
                  </>
                )}
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={locked || (spoken ? !draft.audio : (!draft.content.trim() && !draft.file))} onClick={() => submit(assignment.id, true)}>Save draft</Button>
                  <Button size="sm" disabled={locked || (spoken ? !draft.audio : (!draft.content.trim() && !draft.file))} onClick={() => submit(assignment.id, false)}>
                    Submit
                  </Button>
                </div>
                </>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
