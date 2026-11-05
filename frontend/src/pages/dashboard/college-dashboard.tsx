import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { GraduationCap, Layers, Calendar, CheckSquare, ArrowUpRight, Download } from 'lucide-react';
import { Link } from 'react-router-dom';

export const CollegeDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="College Placement Coordinator Dashboard"
        description="Monitor student participation, batch progress, and vendor training delivery."
      >
        <Link to="/reports">
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" /> Download Reports
          </Button>
        </Link>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="College Students Enrolled"
          value="400"
          description="100% batch allocated"
          icon={GraduationCap}
        />
        <StatCard
          title="Active Training Batches"
          value="10"
          description="Batch A to J"
          icon={Layers}
        />
        <StatCard
          title="Attendance Percentage"
          value="89.2%"
          description="College average"
          icon={CheckSquare}
        />
        <StatCard
          title="Sessions Completed"
          value="38 / 100"
          description="38% programme completed"
          icon={Calendar}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Today's Scheduled Sessions</CardTitle>
            <CardDescription>Parallel 9:00 AM – 12:00 PM slots</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { batch: 'Batch A', room: 'Hall 101', trainer: 'Dr. Sarah Smith', topic: 'Day 4: Pronunciation & Speaking' },
              { batch: 'Batch B', room: 'Hall 102', trainer: 'Mr. David Lee', topic: 'Day 4: Pronunciation & Speaking' },
              { batch: 'Batch C', room: 'Hall 103', trainer: 'Ms. Emily Davis', topic: 'Day 4: Pronunciation & Speaking' },
            ].map((s) => (
              <div key={s.batch} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <h4 className="font-semibold text-sm">{s.batch} ({s.room})</h4>
                  <p className="text-xs text-muted-foreground">{s.trainer} • {s.topic}</p>
                </div>
                <StatusBadge status="SCHEDULED" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>College Placement Oversight</CardTitle>
            <CardDescription>Compliance & quality monitoring</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border p-4 bg-muted/40">
              <h4 className="font-semibold text-sm">Attendance Policy Warning</h4>
              <p className="text-xs text-muted-foreground mt-1">
                3 students in Batch G have fallen below the 75% attendance threshold. Automated reminders have been dispatched.
              </p>
            </div>
            <div className="rounded-lg border p-4 bg-muted/40">
              <h4 className="font-semibold text-sm">Mid-Term Assessment Scheduled</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Day 5 practical speaking evaluations commence tomorrow across all 10 batches.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
