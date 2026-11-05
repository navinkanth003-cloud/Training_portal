import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Download, AlertTriangle } from 'lucide-react';

export const AttendanceReportPage: React.FC = () => {
  const batchStats = [
    { name: 'Batch A', students: 40, sessions: 4, avgRate: 92.5, atRisk: 1 },
    { name: 'Batch B', students: 40, sessions: 4, avgRate: 91.0, atRisk: 2 },
    { name: 'Batch C', students: 40, sessions: 4, avgRate: 88.0, atRisk: 3 },
    { name: 'Batch D', students: 40, sessions: 3, avgRate: 85.5, atRisk: 4 },
    { name: 'Batch E', students: 40, sessions: 3, avgRate: 89.0, atRisk: 2 },
    { name: 'Batch F', students: 40, sessions: 3, avgRate: 87.5, atRisk: 3 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Analytics & Reports"
        description="Monitor batch attendance percentages and identify students below the 75% threshold."
      >
        <Button variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" /> Export Report (CSV)
        </Button>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle>Batch Attendance Summaries</CardTitle>
          <CardDescription>Based on completed session records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch Name</TableHead>
                  <TableHead>Enrolled Students</TableHead>
                  <TableHead>Conducted Sessions</TableHead>
                  <TableHead>Average Attendance</TableHead>
                  <TableHead>Students Below 75%</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batchStats.map((b) => (
                  <TableRow key={b.name}>
                    <TableCell className="font-semibold text-sm">{b.name}</TableCell>
                    <TableCell className="text-xs">{b.students}</TableCell>
                    <TableCell className="text-xs">{b.sessions} Sessions</TableCell>
                    <TableCell className="font-bold text-xs text-primary">{b.avgRate}%</TableCell>
                    <TableCell>
                      {b.atRisk > 0 ? (
                        <span className="flex items-center text-xs font-semibold text-amber-600 dark:text-amber-400 gap-1">
                          <AlertTriangle className="h-3.5 w-3.5" /> {b.atRisk} Students
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8 text-xs">
                        View List
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
