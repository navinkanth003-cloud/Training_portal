import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Banner } from '@/components/shared/banner';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyQueue, QueueBadge, QueueHeading, formatWhen } from '@/components/shared/queue';
import { apiDownload, apiGet, getErrorMessage } from '@/lib/api';
import { apiClient } from '@/lib/axios';
import { RemoteAudio, RemoteImage, VoiceRecorder } from '@/components/shared/voice-recorder';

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
  hasPromptImage?: boolean;
  dueAt?: string;
  moduleTitle?: string;
  batchName?: string;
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
  const [filter, setFilter] = useState<'ALL' | 'TODO' | 'SUBMITTED' | 'REVIEWED'>('ALL');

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

  const bucketOf = (submission?: Submission | null) => {
    if (submission?.status === 'EVALUATED') return 'REVIEWED' as const;
    if (submission?.status === 'SUBMITTED' || submission?.status === 'LATE') return 'SUBMITTED' as const;
    return 'TODO' as const;
  };
  const counts = {
    ALL: rows.length,
    TODO: rows.filter((row) => bucketOf(row.submission) === 'TODO').length,
    SUBMITTED: rows.filter((row) => bucketOf(row.submission) === 'SUBMITTED').length,
    REVIEWED: rows.filter((row) => bucketOf(row.submission) === 'REVIEWED').length,
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My assignments" />
      <Banner error={error} notice={notice} />
      {error && <Button size="sm" variant="outline" onClick={() => load()}>Try again</Button>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Assignment status">
        {([
          ['ALL', `All ${counts.ALL}`],
          ['TODO', `To do ${counts.TODO}`],
          ['SUBMITTED', `Submitted ${counts.SUBMITTED}`],
          ['REVIEWED', `Reviewed ${counts.REVIEWED}`],
        ] as const).map(([value, label]) => (
          <Button key={value} size="sm" className="min-h-10" variant={filter === value ? 'default' : 'outline'} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</Button>
        ))}
      </div>
      {loading && (
        <div className="grid gap-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      )}
      {!loading && rows.length === 0 && <EmptyQueue title="No assignments yet." />}
      {!loading && rows.length > 0 && ([
        { key: 'TODO' as const, title: 'To do next', emptyTitle: 'Nothing to do right now.' },
        { key: 'SUBMITTED' as const, title: 'Submitted', emptyTitle: 'Nothing is waiting for review.' },
        { key: 'REVIEWED' as const, title: 'Reviewed', emptyTitle: 'No feedback yet.' },
      ].filter((group) => filter === 'ALL' || filter === group.key).map((group) => {
        const items = rows.filter((row) => bucketOf(row.submission) === group.key);
        return (
          <section key={group.key} className="space-y-3">
            <QueueHeading title={group.title} />
            {items.length === 0 && <EmptyQueue title={group.emptyTitle} />}
            {items.map(({ assignment, submission }) => {
              const locked = Boolean(submission) && submission?.status !== 'DRAFT';
              const spoken = assignment.responseType === 'SPEAK';
              const listening = assignment.responseType === 'LISTEN';
              const draft = drafts[assignment.id] ?? { content: submission?.content || '' };
              const overdue = Boolean(assignment.dueAt && new Date(assignment.dueAt).getTime() < Date.now() && !locked);
              const badge = submission?.status === 'EVALUATED' ? 'Reviewed' : submission?.status === 'LATE' ? 'Late' : overdue ? 'Overdue' : submission?.status === 'DRAFT' ? 'Draft' : submission?.status === 'SUBMITTED' ? 'Submitted' : 'To do';
              const tone = submission?.status === 'EVALUATED' ? 'done' : submission?.status === 'LATE' || overdue || submission?.status === 'DRAFT' ? 'attention' : 'neutral';
              return (
                <Card key={assignment.id} className="transition-colors hover:border-primary/40">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{assignment.title}</CardTitle>
                      <QueueBadge tone={tone}>{badge}</QueueBadge>
                    </div>
                    <CardDescription>
                      {assignment.moduleTitle || 'Practice'}{assignment.batchName ? ` · ${assignment.batchName}` : ''}
                      {assignment.dueAt ? ` · Due ${formatWhen(assignment.dueAt)}` : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {assignment.description && <p className="text-sm">{assignment.description}</p>}
                    {assignment.instructions && <p className="text-sm">{assignment.instructions}</p>}
                    {assignment.hasPromptImage && <RemoteImage url={`/assignments/${assignment.id}/prompt-image`} alt={assignment.title} />}
                    {assignment.hasPromptAudio && (
                      <div className="grid gap-1">
                        <p className="text-sm font-medium">{listening ? 'Listening clip' : 'Trainer recording'}</p>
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
                      <p className="text-sm">Feedback: {submission.marks != null ? `${submission.marks} marks` : 'Reviewed'}{submission.teacherComments ? ` · ${submission.teacherComments}` : ''}</p>
                    )}
                    {(submission?.status === 'SUBMITTED' || submission?.status === 'LATE') && <p className="text-sm text-muted-foreground">Submitted {submission.submittedAt ? formatWhen(submission.submittedAt) : ''}</p>}
                    {submission?.status === 'DRAFT' && <p className="text-sm text-muted-foreground">Draft saved</p>}
                    {submission?.content && locked && <p className="text-sm">{submission.content}</p>}
                    {submission?.fileName && (
                      <Button size="sm" variant="outline" className="min-h-10" onClick={() => apiDownload(`/assignments/submissions/${submission.id}/file`, submission.fileName || 'submission')}>
                        View {submission.fileName}
                      </Button>
                    )}
                    {!locked && (
                      <div className="grid gap-2">
                        {listening && !locked && <p className="text-sm">Listen to the clip, then write your answer.</p>}
                        {spoken ? (
                          <VoiceRecorder
                            label="Record your voice or upload an audio file"
                            onRecorded={(file) => setDrafts({ ...drafts, [assignment.id]: { ...draft, audio: file } })}
                          />
                        ) : (
                          <>
                            <Label>Your response</Label>
                            <Textarea
                              value={draft.content}
                              onChange={(event) => setDrafts({ ...drafts, [assignment.id]: { ...draft, content: event.target.value } })}
                            />
                            <Label>File (PDF, DOCX, PNG, JPG, or TXT, up to 16 MB)</Label>
                            <Input
                              type="file"
                              accept=".pdf,.docx,.png,.jpg,.jpeg,.txt"
                              onChange={(event) => setDrafts({ ...drafts, [assignment.id]: { ...draft, file: event.target.files?.[0] } })}
                            />
                          </>
                        )}
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button size="sm" variant="outline" className="min-h-10 w-full sm:w-auto" disabled={spoken ? !draft.audio : (!draft.content.trim() && !draft.file)} onClick={() => submit(assignment.id, true)}>Save draft</Button>
                          <Button size="sm" className="min-h-10 w-full sm:w-auto" disabled={spoken ? !draft.audio : (!draft.content.trim() && !draft.file)} onClick={() => submit(assignment.id, false)}>
                            Submit
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </section>
        );
      }))}
    </div>
  );
};
