import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Download, UploadCloud, CheckCircle2, FileSpreadsheet, Loader2 } from 'lucide-react';
import apiClient, { getErrorMessage } from '@/lib/axios';
import { API_ROUTES } from '@/lib/constants';
import { DEFAULT_COLLEGE_ID } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { Banner } from '@/components/shared/banner';

export const StudentImportPage: React.FC = () => {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{ totalCreated: number; totalSkipped: number; totalFailed: number; failedRows?: { rowNumber: number; registerNumber?: string; errorMessage?: string }[] } | null>(null);
  const [preview, setPreview] = useState<{ total: number; ready: number; duplicates: number; invalid: number; rows: { rowNumber: number; registerNumber?: string; fullName?: string; email?: string; valid: boolean; errorMessage?: string }[] } | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const collegeId = user?.collegeId || DEFAULT_COLLEGE_ID;

  const handlePreview = async () => {
    if (!file) return;
    try {
      setIsUploading(true);
      setError('');
      setResult(null);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('collegeId', collegeId);
      const res = await apiClient.post('/students/import/preview', formData);
      setPreview(res.data.data);
    } catch (err: unknown) {
      setPreview(null);
      setError(getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    try {
      setIsUploading(true);
      setError('');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('collegeId', collegeId);
      const res = await apiClient.post(API_ROUTES.STUDENTS.IMPORT, formData);
      setResult(res.data.data);
      setPreview(null);
    } catch (err: unknown) {
      setResult(null);
      setError(getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const downloadErrors = () => {
    const rows = preview?.rows.filter((row) => !row.valid) ?? result?.failedRows ?? [];
    const lines = ['Row,Register number,Problem', ...rows.map((row) => `${row.rowNumber},${row.registerNumber || ''},${row.errorMessage || 'Invalid'}`)];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'import-errors.csv';
    link.click();
  };

  const downloadTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,register_number,full_name,email,phone,department,year_of_study,section\n' +
      'REG2026001,John Doe,john.doe@example.com,9876543210,CSE,3,A\n' +
      'REG2026002,Jane Smith,jane.smith@example.com,9876543211,ECE,3,B\n';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'student_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Banner error={error} />
      <PageHeader
        title="Student Bulk Onboarding"
        description="Upload CSV or Excel (.xlsx) file containing 400 students to auto-create credentials and profiles."
      >
        <Button variant="outline" size="sm" onClick={downloadTemplate}>
          <Download className="mr-2 h-4 w-4" /> Download Import Template
        </Button>
      </PageHeader>

      <div className="grid gap-6 md:grid-cols-3">
        {/* File Upload Zone */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Upload Spreadsheet</CardTitle>
            <CardDescription>Supported formats: .csv, .xlsx, .xls (Max 10MB)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center hover:bg-muted/40 transition-colors">
              <UploadCloud className="h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-sm font-semibold">Select student spreadsheet file</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Drag and drop or browse from your computer
              </p>
              <input
                type="file"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileChange}
                className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
            </div>

            {file && (
              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/30">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-success" />
                  <div>
                    <p className="text-sm font-semibold leading-none">{file.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handlePreview} disabled={isUploading}>Check file</Button>
                  <Button size="sm" onClick={handleUpload} disabled={isUploading || !preview || preview.ready === 0}>
                    {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Create {preview?.ready ?? 0} accounts
                  </Button>
                </div>
              </div>
            )}

            {preview && (
              <div className="space-y-2 text-sm">
                <p>{preview.ready} ready, {preview.duplicates} duplicates, {preview.invalid} invalid, {preview.total} rows.</p>
                {preview.rows.filter((row) => !row.valid).slice(0, 8).map((row) => (
                  <p key={row.rowNumber} className="text-xs text-muted-foreground">Row {row.rowNumber}: {row.registerNumber || row.fullName} — {row.errorMessage}</p>
                ))}
                {preview.rows.some((row) => !row.valid) && <Button size="sm" variant="outline" onClick={downloadErrors}>Download error file</Button>}
              </div>
            )}

            {result && (
              <Alert className="border-success/30 bg-accent text-foreground">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <AlertTitle className="font-semibold">Import Complete</AlertTitle>
                <AlertDescription className="text-xs mt-1">
                  Successfully created {result.totalCreated} student accounts. Skipped: {result.totalSkipped}, Failed: {result.totalFailed}.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Validation Rules</CardTitle>
            <CardDescription>Required spreadsheet structure</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
            <p>1. <strong>Register Number</strong> must be unique within the college.</p>
            <p>2. <strong>College Email</strong> must be valid and unused.</p>
            <p>3. Default password for imported students: <code>Student@123</code>.</p>
            <p>4. After importing, proceed to <strong>Batch Allocation</strong> to assign students across the 10 planned batches (40 students per batch).</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
