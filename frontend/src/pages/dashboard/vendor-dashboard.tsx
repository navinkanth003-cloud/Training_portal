import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { Users, GraduationCap, Layers, Calendar, CheckCircle2, TrendingUp, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const VendorDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Administrator Dashboard"
        description="Overview of communication skills training programme operations and delivery metrics."
      >
        <Link to="/timetable">
          <Button size="sm">
            <Calendar className="mr-2 h-4 w-4" /> View Full Timetable
          </Button>
        </Link>
      </PageHeader>

      {/* Metric Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Enrolled Students"
          value="400"
          description="Across 10 active batches"
          icon={GraduationCap}
        />
        <StatCard
          title="Batches Operating"
          value="10"
          description="Capacity 40 students each"
          icon={Layers}
        />
        <StatCard
          title="Total Programme Hours"
          value="30 hrs"
          description="10 modules per batch"
          icon={Calendar}
        />
        <StatCard
          title="Overall Attendance Rate"
          value="88.4%"
          description="+2.1% from baseline target"
          icon={TrendingUp}
          trend={{ value: 2.1, isPositive: true }}
        />
      </div>

      {/* Main Grid: Batches & Quick Actions */}
      <div className="grid gap-6 md:grid-cols-7">
        {/* Active Batches Status */}
        <Card className="md:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Batch Progress Overview</CardTitle>
              <CardDescription>Parallel 10-batch delivery tracking</CardDescription>
            </div>
            <Link to="/batches" className="text-xs text-primary hover:underline flex items-center">
              View all <ArrowUpRight className="ml-1 h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'Batch A', students: 40, trainer: 'Trainer 1', day: 'Day 4 / 10', status: 'IN_PROGRESS' },
                { name: 'Batch B', students: 40, trainer: 'Trainer 2', day: 'Day 4 / 10', status: 'IN_PROGRESS' },
                { name: 'Batch C', students: 40, trainer: 'Trainer 3', day: 'Day 4 / 10', status: 'IN_PROGRESS' },
                { name: 'Batch D', students: 40, trainer: 'Trainer 4', day: 'Day 3 / 10', status: 'SCHEDULED' },
                { name: 'Batch E', students: 40, trainer: 'Trainer 5', day: 'Day 3 / 10', status: 'SCHEDULED' },
              ].map((batch) => (
                <div key={batch.name} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <h4 className="font-semibold text-sm">{batch.name}</h4>
                    <p className="text-xs text-muted-foreground">
                      {batch.students} students • {batch.trainer} • {batch.day}
                    </p>
                  </div>
                  <StatusBadge status={batch.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Operations */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Quick Operations</CardTitle>
            <CardDescription>Core administrative workflows</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/students/import" className="block">
              <Button variant="outline" className="w-full justify-start h-12">
                <GraduationCap className="mr-3 h-5 w-5 text-primary" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Bulk Import Students</div>
                  <div className="text-xs text-muted-foreground">Upload CSV or Excel for 400 students</div>
                </div>
              </Button>
            </Link>

            <Link to="/batches/allocate" className="block">
              <Button variant="outline" className="w-full justify-start h-12">
                <Layers className="mr-3 h-5 w-5 text-primary" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Allocate Batches</div>
                  <div className="text-xs text-muted-foreground">Auto-generate 10 batches & allocate</div>
                </div>
              </Button>
            </Link>

            <Link to="/curriculum" className="block">
              <Button variant="outline" className="w-full justify-start h-12">
                <CheckCircle2 className="mr-3 h-5 w-5 text-primary" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Curriculum (10 Modules)</div>
                  <div className="text-xs text-muted-foreground">Review 30-hour course objectives</div>
                </div>
              </Button>
            </Link>

            <Link to="/reports" className="block">
              <Button variant="outline" className="w-full justify-start h-12">
                <TrendingUp className="mr-3 h-5 w-5 text-primary" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Analytics & Reports</div>
                  <div className="text-xs text-muted-foreground">College delivery & attendance reports</div>
                </div>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
