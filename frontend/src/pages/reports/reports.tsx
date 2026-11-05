import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, FileSpreadsheet, FileText, CheckCircle2, TrendingUp, BarChart2 } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const [downloading, setDownloading] = useState<string | null>(null);

  const triggerDownload = (reportName: string) => {
    setDownloading(reportName);
    setTimeout(() => {
      setDownloading(null);
      // Trigger simple CSV download
      const csvData = `Report,${reportName}\nGenerated_At,${new Date().toISOString()}\nTotal_Students,400\nTotal_Batches,10\nProgramme,Communication Skills (30 Hours)\nStatus,In Progress\n`;
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('href', url);
      a.setAttribute('download', `${reportName.toLowerCase().replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, 600);
  };

  const reportItems = [
    {
      id: 'attendance-master',
      title: 'Student Master Attendance Report',
      description: 'Session-wise attendance register for all 400 students across 10 batches with attendance percentages.',
      format: 'CSV / Excel',
    },
    {
      id: 'delivery-report',
      title: 'Training Delivery & Hours Report',
      description: 'Planned vs completed sessions, classroom allocation, and trainer teaching hours delivered.',
      format: 'PDF / CSV',
    },
    {
      id: 'assessment-report',
      title: 'Pre vs Post Programme Improvement Analytics',
      description: 'Criterion-wise score comparisons across 10 skill dimensions demonstrating measurable impact.',
      format: 'PDF / Excel',
    },
    {
      id: 'closure-summary',
      title: 'Executive Programme Closure Report',
      description: 'Comprehensive report for college placement administration and vendor leadership.',
      format: 'Formal PDF Report',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reporting & Programme Analytics"
        description="Generate and export audit-ready reports for vendor stakeholders and college placement authorities."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {reportItems.map((r) => (
          <Card key={r.id} className="hover:border-primary/50 transition-colors">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-primary" /> {r.format}
                </span>
              </div>
              <CardTitle className="text-base font-bold mt-1">{r.title}</CardTitle>
              <CardDescription className="text-xs leading-relaxed">{r.description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-2 flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => triggerDownload(r.title)}
                disabled={downloading === r.title}
                className="text-xs"
              >
                <Download className="mr-2 h-4 w-4" />
                {downloading === r.title ? 'Generating...' : 'Export Report'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
