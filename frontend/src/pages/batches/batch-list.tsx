import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { Users, Plus, ArrowRight, UserCheck } from 'lucide-react';

export const BatchListPage: React.FC = () => {
  const batches = [
    { name: 'Batch A', capacity: 40, enrolled: 40, trainer: 'Dr. Sarah Smith', room: 'Hall 101', progress: 40, status: 'ACTIVE' },
    { name: 'Batch B', capacity: 40, enrolled: 40, trainer: 'Dr. Sarah Smith', room: 'Hall 102', progress: 40, status: 'ACTIVE' },
    { name: 'Batch C', capacity: 40, enrolled: 40, trainer: 'Mr. David Lee', room: 'Hall 103', progress: 40, status: 'ACTIVE' },
    { name: 'Batch D', capacity: 40, enrolled: 40, trainer: 'Mr. David Lee', room: 'Hall 104', progress: 30, status: 'ACTIVE' },
    { name: 'Batch E', capacity: 40, enrolled: 40, trainer: 'Ms. Emily Davis', room: 'Hall 105', progress: 30, status: 'ACTIVE' },
    { name: 'Batch F', capacity: 40, enrolled: 40, trainer: 'Ms. Emily Davis', room: 'Hall 106', progress: 30, status: 'ACTIVE' },
    { name: 'Batch G', capacity: 40, enrolled: 40, trainer: 'Dr. Rajesh Kumar', room: 'Hall 107', progress: 20, status: 'ACTIVE' },
    { name: 'Batch H', capacity: 40, enrolled: 40, trainer: 'Dr. Rajesh Kumar', room: 'Hall 108', progress: 20, status: 'ACTIVE' },
    { name: 'Batch I', capacity: 40, enrolled: 40, trainer: 'Ms. Pooja Sharma', room: 'Hall 109', progress: 10, status: 'ACTIVE' },
    { name: 'Batch J', capacity: 40, enrolled: 40, trainer: 'Ms. Pooja Sharma', room: 'Hall 110', progress: 10, status: 'ACTIVE' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch Management"
        description="10 Planned Batches of 40 students each (Total 400 students across 30 hours)."
      >
        <Link to="/batches/allocate">
          <Button size="sm">
            <UserCheck className="mr-2 h-4 w-4" /> Batch Allocation & Transfers
          </Button>
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {batches.map((b) => (
          <Card key={b.name} className="overflow-hidden hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold">{b.name}</CardTitle>
                <StatusBadge status={b.status} />
              </div>
              <CardDescription className="text-xs">
                {b.trainer} • {b.room}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Users className="h-3.5 w-3.5" /> Enrolled:
                </span>
                <span>{b.enrolled} / {b.capacity} Students</span>
              </div>

              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Programme Progress</span>
                  <span>{b.progress}%</span>
                </div>
                <Progress value={b.progress} className="h-2" />
              </div>

              <div className="pt-2 border-t flex justify-end">
                <Button variant="ghost" size="sm" className="h-7 text-xs font-medium">
                  View Students <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
