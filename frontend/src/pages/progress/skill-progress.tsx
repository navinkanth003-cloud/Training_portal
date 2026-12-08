import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Banner } from '@/components/shared/banner';
import { apiGet, getErrorMessage } from '@/lib/api';

interface Skill { skill: string; score?: number; maxScore?: number; comments?: string; }
interface Comparison { preTitle?: string; preScore?: number; preMax?: number; postTitle?: string; postScore?: number; postMax?: number; preGradedBy?: string; postGradedBy?: string; }
interface Mine {
  assignment: { id: string; title: string };
  submission?: { status: string; marks?: number; teacherComments?: string } | null;
}
interface Attempt { id: string; templateTitle: string; totalScore?: number | null; status: string; trainerComments?: string; scoreVisible?: boolean; }

export const SkillProgressPage: React.FC = () => {
  const [rows, setRows] = useState<Skill[]>([]);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [gradedWork, setGradedWork] = useState<Mine[]>([]);
  const [gradedAttempts, setGradedAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiGet<Skill[]>('/students/me/skills'),
      apiGet<Comparison>('/students/me/comparison'),
      apiGet<Mine[]>('/assignments/mine'),
      apiGet<Attempt[]>('/assessments/attempts/mine'),
    ])
      .then(([skills, scores, assignments, attempts]) => {
        setRows(skills ?? []);
        setComparison(scores);
        setGradedWork((assignments ?? []).filter((item) => item.submission?.status === 'EVALUATED'));
        setGradedAttempts((attempts ?? []).filter((item) => item.scoreVisible !== false && item.totalScore != null));
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="My progress" description="Assignment marks appear after a trainer saves them. A multiple-choice score appears here when the reveal time your trainer chose has passed. Spoken and written assessments appear after the trainer saves the grade." />
      <Banner error={error} />
      <Card>
        <CardHeader><CardTitle className="text-base">Graded assignments</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {loading && <p className="text-muted-foreground">Loading scores…</p>}
          {!loading && gradedWork.length === 0 && <p className="text-muted-foreground">No assignment has been evaluated yet. Submit the work, then ask your trainer to save the marks. Until then it stays under Assignments as Submitted.</p>}
          {gradedWork.map((item) => (
            <p key={item.assignment.id}>
              {item.assignment.title}: {item.submission?.marks ?? '—'}
              {item.submission?.teacherComments ? ` • ${item.submission.teacherComments}` : ''}
            </p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Graded assessments</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!loading && gradedAttempts.length === 0 && <p className="text-muted-foreground">No assessment grade yet. A score appears here after your trainer saves it on the submitted attempt.</p>}
          {gradedAttempts.map((item) => (
            <p key={item.id}>
              {item.templateTitle}: {item.totalScore ?? '—'}
              {item.trainerComments ? ` • ${item.trainerComments}` : ''}
            </p>
          ))}
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Pre-training</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {comparison?.preScore == null ? (
              <p>Your trainer fills this. They create an assessment with type Pre-training, you submit it, and they open that attempt and choose Save grade. The grade they save is the score shown here.</p>
            ) : (
              <p>{comparison.preTitle}: {comparison.preScore} / {comparison.preMax}{comparison.preGradedBy ? `. Saved by ${comparison.preGradedBy}.` : '.'}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Post-training</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {comparison?.postScore == null ? (
              <p>Your trainer fills this the same way, using an assessment with type Post-training. A module test or an assignment mark does not change this card.</p>
            ) : (
              <p>{comparison.postTitle}: {comparison.postScore} / {comparison.postMax}{comparison.postGradedBy ? `. Saved by ${comparison.postGradedBy}.` : '.'}</p>
            )}
          </CardContent>
        </Card>
      </div>
      {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground">No separate skill score has been recorded yet.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((row) => (
          <Card key={row.skill}>
            <CardHeader><CardTitle className="text-base">{row.skill}</CardTitle></CardHeader>
            <CardContent className="text-sm">
              <p>{row.score ?? '—'} / {row.maxScore ?? '—'}</p>
              {row.comments && <p className="text-muted-foreground">{row.comments}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
