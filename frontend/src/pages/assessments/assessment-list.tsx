import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Award, Plus, Clock, Users, ArrowRight } from 'lucide-react';

export const AssessmentListPage: React.FC = () => {
  const assessments = [
    { id: '1', title: 'Pre-Training Baseline Diagnostic Test', type: 'PRE_TRAINING', marks: 100, completed: '400 / 400', avgScore: '58.4%', status: 'COMPLETED' },
    { id: '2', title: 'Speaking Fluency & Pronunciation Rubric', type: 'MODULE', marks: 50, completed: '240 / 400', avgScore: '71.2%', status: 'IN_PROGRESS' },
    { id: '3', title: 'Group Discussion & Body Language Evaluation', type: 'MODULE', marks: 50, completed: '0 / 400', avgScore: '—', status: 'SCHEDULED' },
    { id: '4', title: 'Final Comprehensive Post-Training Assessment', type: 'POST_TRAINING', marks: 100, completed: '0 / 400', avgScore: '—', status: 'SCHEDULED' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assessments & Skill Evaluations"
        description="Rubric evaluations across 10 skill dimensions and Pre/Post programme comparative analytics."
      >
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> New Assessment Template
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        {assessments.map((test) => (
          <Card key={test.id} className="hover:border-primary/50 transition-colors">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {test.type.replace('_', ' ')}
                </span>
                <StatusBadge status={test.status} />
              </div>
              <CardTitle className="text-base font-bold mt-1">{test.title}</CardTitle>
              <CardDescription className="text-xs">
                Max Marks: {test.marks} • Evaluated by Trainer Rubric
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-xs text-muted-foreground border-t pt-3">
                <span className="flex items-center gap-1 font-medium">
                  <Users className="h-3.5 w-3.5" /> Participation: {test.completed}
                </span>
                <span className="font-bold text-foreground">Avg: {test.avgScore}</span>
              </div>

              <div className="flex justify-end pt-1">
                <Button variant="ghost" size="sm" className="h-7 text-xs font-medium">
                  View Results & Rubrics <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
