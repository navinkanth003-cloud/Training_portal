import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/shared/status-badge';
import { Calendar, Plus, Clock, MapPin, User, ChevronLeft, ChevronRight } from 'lucide-react';

export const TimetablePage: React.FC = () => {
  const [selectedBatch, setSelectedBatch] = useState('ALL');

  const sessions = [
    { id: '1', batch: 'Batch A', module: 'Day 4: Speaking Skills & Pronunciation', room: 'Hall 101', trainer: 'Dr. Sarah Smith', time: '09:00 - 12:00', date: 'Today', status: 'SCHEDULED' },
    { id: '2', batch: 'Batch B', module: 'Day 4: Speaking Skills & Pronunciation', room: 'Hall 102', trainer: 'Dr. Sarah Smith', time: '13:00 - 16:00', date: 'Today', status: 'SCHEDULED' },
    { id: '3', batch: 'Batch C', module: 'Day 4: Speaking Skills & Pronunciation', room: 'Hall 103', trainer: 'Mr. David Lee', time: '09:00 - 12:00', date: 'Today', status: 'SCHEDULED' },
    { id: '4', batch: 'Batch D', module: 'Day 4: Speaking Skills & Pronunciation', room: 'Hall 104', trainer: 'Mr. David Lee', time: '13:00 - 16:00', date: 'Today', status: 'SCHEDULED' },
    { id: '5', batch: 'Batch E', module: 'Day 3: Listening Skills & Note Taking', room: 'Hall 105', trainer: 'Ms. Emily Davis', time: '09:00 - 12:00', date: 'Today', status: 'SCHEDULED' },
    { id: '6', batch: 'Batch F', module: 'Day 3: Listening Skills & Note Taking', room: 'Hall 106', trainer: 'Ms. Emily Davis', time: '13:00 - 16:00', date: 'Today', status: 'SCHEDULED' },
  ];

  const filtered = selectedBatch === 'ALL' ? sessions : sessions.filter((s) => s.batch === selectedBatch);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable & Schedule"
        description="Parallel batch session delivery across 10 classrooms with conflict prevention."
      >
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> Schedule New Session
        </Button>
      </PageHeader>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-bold">Week of Nov 4 – Nov 8, 2026</span>
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="w-48">
            <Select value={selectedBatch} onValueChange={setSelectedBatch}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Batch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Batches</SelectItem>
                <SelectItem value="Batch A">Batch A</SelectItem>
                <SelectItem value="Batch B">Batch B</SelectItem>
                <SelectItem value="Batch C">Batch C</SelectItem>
                <SelectItem value="Batch D">Batch D</SelectItem>
                <SelectItem value="Batch E">Batch E</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-3">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border p-4 hover:border-primary/50 transition-colors gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-primary">{s.batch}</span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs font-medium text-muted-foreground">{s.date}</span>
                    <StatusBadge status={s.status} />
                  </div>
                  <h4 className="font-semibold text-sm">{s.module}</h4>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {s.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {s.room}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" /> {s.trainer}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="text-xs h-8">
                    Session Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
