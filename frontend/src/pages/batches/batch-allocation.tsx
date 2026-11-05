import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Layers, CheckCircle2, ArrowRightLeft } from 'lucide-react';

export const BatchAllocationPage: React.FC = () => {
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAutoGenerate = () => {
    setSuccessMsg('Successfully validated and balanced 400 students across 10 batches (Batch A to Batch J). Capacity: 40/40 each.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch Allocation & Student Transfers"
        description="Allocate imported students to batches and perform audited student transfers."
      />

      {successMsg && (
        <Alert className="border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription>{successMsg}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Auto Batch Allocation */}
        <Card>
          <CardHeader>
            <CardTitle>Automatic Batch Balancing</CardTitle>
            <CardDescription>
              Divide unallocated students evenly into batches of 40 based on department and section.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4 bg-muted/30 text-xs text-muted-foreground space-y-1">
              <p>• Total Students: <strong>400</strong></p>
              <p>• Planned Batches: <strong>10</strong> (A through J)</p>
              <p>• Batch Limit: <strong>40 students max</strong> per batch</p>
            </div>
            <Button onClick={handleAutoGenerate} className="w-full">
              <Layers className="mr-2 h-4 w-4" /> Run Balanced Auto-Allocation
            </Button>
          </CardContent>
        </Card>

        {/* Student Transfer Workflow */}
        <Card>
          <CardHeader>
            <CardTitle>Student Batch Transfer</CardTitle>
            <CardDescription>
              Transfer an enrolled student to another batch with audited reason.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="student">Select Student</Label>
              <Select>
                <SelectTrigger id="student">
                  <SelectValue placeholder="Choose student..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="s1">Aarav Sharma (REG2026001 - Batch A)</SelectItem>
                  <SelectItem value="s2">Ananya Verma (REG2026002 - Batch A)</SelectItem>
                  <SelectItem value="s3">Rohan Patel (REG2026003 - Batch B)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetBatch">Destination Batch</Label>
              <Select>
                <SelectTrigger id="targetBatch">
                  <SelectValue placeholder="Target batch..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bB">Batch B (1 slot available)</SelectItem>
                  <SelectItem value="bC">Batch C (2 slots available)</SelectItem>
                  <SelectItem value="bD">Batch D (Full)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => setSuccessMsg('Student transfer logged and effective immediately.')}
            >
              <ArrowRightLeft className="mr-2 h-4 w-4" /> Process Transfer Request
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
