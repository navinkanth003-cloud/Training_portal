import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Calendar, Mail, Phone } from 'lucide-react';

export const TeacherListPage: React.FC = () => {
  const mockTeachers = [
    { id: '1', name: 'Dr. Sarah Smith', email: 'sarah.smith@ptms.com', phone: '+91 98765 43210', spec: 'Phonetics & Pronunciation', exp: '8 Years', activeBatches: 'Batch A, Batch B', status: 'ACTIVE' },
    { id: '2', name: 'Mr. David Lee', email: 'david.lee@ptms.com', phone: '+91 98765 43211', spec: 'Public Speaking & GD', exp: '6 Years', activeBatches: 'Batch C, Batch D', status: 'ACTIVE' },
    { id: '3', name: 'Ms. Emily Davis', email: 'emily.davis@ptms.com', phone: '+91 98765 43212', spec: 'Business Communication', exp: '5 Years', activeBatches: 'Batch E, Batch F', status: 'ACTIVE' },
    { id: '4', name: 'Dr. Rajesh Kumar', email: 'rajesh.kumar@ptms.com', phone: '+91 98765 43213', spec: 'Interview Preparation', exp: '10 Years', activeBatches: 'Batch G, Batch H', status: 'ACTIVE' },
    { id: '5', name: 'Ms. Pooja Sharma', email: 'pooja.sharma@ptms.com', phone: '+91 98765 43214', spec: 'Interpersonal Etiquette', exp: '7 Years', activeBatches: 'Batch I, Batch J', status: 'ACTIVE' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Management"
        description="Manage vendor trainers, availability calendars, and batch allocations."
      >
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Trainer
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4">
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trainer Name</TableHead>
                  <TableHead>Contact Info</TableHead>
                  <TableHead>Specialization</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Assigned Batches</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockTeachers.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-semibold text-sm">{t.name}</TableCell>
                    <TableCell className="text-xs space-y-0.5">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Mail className="h-3 w-3" /> {t.email}
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="h-3 w-3" /> {t.phone}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{t.spec}</TableCell>
                    <TableCell className="text-xs">{t.exp}</TableCell>
                    <TableCell className="text-xs font-semibold">{t.activeBatches}</TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" className="h-8 text-xs">
                        <Calendar className="mr-1.5 h-3.5 w-3.5" /> Availability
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
