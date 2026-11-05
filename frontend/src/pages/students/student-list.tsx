import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Upload, Search, Filter, Plus } from 'lucide-react';

export const StudentListPage: React.FC = () => {
  const [search, setSearch] = useState('');

  // Sample student list for 400-student model
  const mockStudents = [
    { id: '1', regNo: 'REG2026001', name: 'Aarav Sharma', email: 'aarav.sharma@college.edu', dept: 'CSE', year: 3, batch: 'Batch A', status: 'ACTIVE' },
    { id: '2', regNo: 'REG2026002', name: 'Ananya Verma', email: 'ananya.verma@college.edu', dept: 'ECE', year: 3, batch: 'Batch A', status: 'ACTIVE' },
    { id: '3', regNo: 'REG2026003', name: 'Rohan Patel', email: 'rohan.patel@college.edu', dept: 'MECH', year: 3, batch: 'Batch B', status: 'ACTIVE' },
    { id: '4', regNo: 'REG2026004', name: 'Priya Nair', email: 'priya.nair@college.edu', dept: 'IT', year: 3, batch: 'Batch B', status: 'ACTIVE' },
    { id: '5', regNo: 'REG2026005', name: 'Vikram Singh', email: 'vikram.singh@college.edu', dept: 'CIVIL', year: 3, batch: 'Batch C', status: 'ACTIVE' },
    { id: '6', regNo: 'REG2026006', name: 'Sneha Rao', email: 'sneha.rao@college.edu', dept: 'CSE', year: 3, batch: 'Batch C', status: 'ACTIVE' },
  ];

  const filtered = mockStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.regNo.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        description="Manage enrolled students, batch assignments, and performance records."
      >
        <Link to="/students/import">
          <Button variant="outline" size="sm">
            <Upload className="mr-2 h-4 w-4" /> Bulk Import (Excel/CSV)
          </Button>
        </Link>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Student
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, reg number, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button variant="outline" size="sm">
                <Filter className="mr-2 h-4 w-4" /> Filters
              </Button>
              <span className="text-xs text-muted-foreground font-medium">
                Showing {filtered.length} of 400 Students
              </span>
            </div>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Register No.</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>College Email</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs font-semibold">{s.regNo}</TableCell>
                    <TableCell className="font-medium text-sm">{s.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{s.email}</TableCell>
                    <TableCell className="text-xs">{s.dept}</TableCell>
                    <TableCell className="text-xs">Year {s.year}</TableCell>
                    <TableCell className="text-xs font-semibold">{s.batch}</TableCell>
                    <TableCell>
                      <StatusBadge status={s.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8 text-xs">
                        View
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
