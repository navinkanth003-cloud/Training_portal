import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/shared/status-badge';
import { BookOpen, CheckSquare, Calendar, Award, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Learning Portal"
        description="Communication Skills Development Programme (Beginner Level)"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Batch"
          value="Batch A"
          description="Hall 101 • 09:00 - 12:00"
          icon={Calendar}
        />
        <StatCard
          title="My Attendance"
          value="100%"
          description="3 / 3 sessions attended"
          icon={CheckSquare}
        />
        <StatCard
          title="Assignments Due"
          value="1"
          description="Self-introduction draft"
          icon={FileText}
        />
        <StatCard
          title="Overall Skill Score"
          value="8.4 / 10"
          description="Speaking & pronunciation"
          icon={Award}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Course Progress (30 Hours)</CardTitle>
            <CardDescription>Day 4 of 10 modules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Modules Completed</span>
                <span>30%</span>
              </div>
              <Progress value={30} className="h-2" />
            </div>

            <div className="rounded-lg border p-3 bg-muted/30">
              <span className="text-xs font-semibold text-primary">NEXT SESSION</span>
              <h4 className="font-semibold text-sm mt-0.5">Day 4: Speaking Skills and Pronunciation</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Tomorrow at 09:00 AM • Training Hall 101</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Assignment</CardTitle>
            <CardDescription>Submission deadline upcoming</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border">
              <div>
                <h4 className="font-semibold text-sm">Self-Introduction & Daily Phrases</h4>
                <p className="text-xs text-muted-foreground">Due tomorrow at 11:59 PM</p>
              </div>
              <Link to="/assignments">
                <Button size="sm">Submit</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
