import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Plus, Calendar, Clock, CheckCircle, FileText } from 'lucide-react';

export const AssignmentListPage: React.FC = () => {
  const assignments = [
    { id: '1', title: 'Self-Introduction & Everyday Sentences', module: 'Day 2: Basic Speaking & Vocabulary', due: 'Nov 6, 2026', submissions: '382 / 400', status: 'ACTIVE' },
    { id: '2', title: 'Listening Comprehension Notes', module: 'Day 3: Listening Skills', due: 'Nov 7, 2026', submissions: '360 / 400', status: 'ACTIVE' },
    { id: '3', title: 'Phonetic Read-Aloud Audio Recording', module: 'Day 4: Speaking Skills & Pronunciation', due: 'Nov 8, 2026', submissions: '120 / 400', status: 'ACTIVE' },
    { id: '4', title: 'Formal Business Email & Paragraph Writing', module: 'Day 7: Reading & Writing Skills', due: 'Nov 11, 2026', submissions: '0 / 400', status: 'SCHEDULED' },
    { id: '5', title: 'Presentation Deck & 2-Min Elevator Pitch', module: 'Day 9: Presentation Skills', due: 'Nov 13, 2026', submissions: '0 / 400', status: 'SCHEDULED' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programme Assignments"
        description="Practical tasks linked to curriculum modules to reinforce speaking, writing, and presentation skills."
      >
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> Create Assignment
        </Button>
      </PageHeader>

      <div className="grid gap-4">
        {assignments.map((a) => (
          <Card key={a.id} className="hover:border-primary/50 transition-colors">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-base">{a.title}</h4>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-xs text-muted-foreground font-medium">{a.module}</p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Due: {a.due}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-foreground">
                    <FileText className="h-3.5 w-3.5" /> Submissions: {a.submissions}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="text-xs">
                  Review Submissions
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
