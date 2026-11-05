import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Calendar, CheckSquare, Layers, Award, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TeacherDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Portal"
        description="Deliver sessions, record daily attendance, and evaluate communication skills."
      >
        <Link to="/attendance/mark">
          <Button size="sm">
            <CheckSquare className="mr-2 h-4 w-4" /> Mark Attendance
          </Button>
        </Link>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Batches"
          value="Batch A & B"
          description="80 students total"
          icon={Layers}
        />
        <StatCard
          title="Today's Sessions"
          value="2"
          description="09:00 - 12:00, 13:00 - 16:00"
          icon={Calendar}
        />
        <StatCard
          title="Attendance Completed"
          value="100%"
          description="For all prior sessions"
          icon={CheckSquare}
        />
        <StatCard
          title="Pending Evaluations"
          value="12"
          description="Speaking rubric scores"
          icon={Award}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Today's Schedule</CardTitle>
          <CardDescription>Click Start Session when beginning training delivery</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border bg-card gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base">Batch A</span>
                <span className="text-sm text-muted-foreground">• Hall 101</span>
                <StatusBadge status="SCHEDULED" />
              </div>
              <h4 className="font-medium text-sm mt-1">Day 4: Speaking Skills and Pronunciation</h4>
              <p className="text-xs text-muted-foreground mt-0.5">09:00 AM – 12:00 PM (3 Hours)</p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/attendance/mark">
                <Button size="sm" variant="outline">
                  <CheckSquare className="mr-2 h-4 w-4" /> Attendance
                </Button>
              </Link>
              <Button size="sm">
                <PlayCircle className="mr-2 h-4 w-4" /> Start Session
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
