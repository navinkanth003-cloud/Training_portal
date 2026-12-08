import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/app-layout';
import { LoginPage } from '@/pages/auth/login';
import { DashboardPage } from '@/pages/dashboard';
import { StudentListPage } from '@/pages/students/student-list';
import { StudentImportPage } from '@/pages/students/student-import';
import { TeacherListPage } from '@/pages/teachers/teacher-list';
import { BatchListPage } from '@/pages/batches/batch-list';
import { BatchAllocationPage } from '@/pages/batches/batch-allocation';
import { CurriculumListPage } from '@/pages/curriculum/curriculum-list';
import { TimetablePage } from '@/pages/timetable/timetable-calendar';
import { MarkAttendancePage } from '@/pages/attendance/mark-attendance';
import { AttendanceReportPage } from '@/pages/attendance/attendance-report';
import { AssignmentListPage } from '@/pages/assignments/assignment-list';
import { AssessmentListPage } from '@/pages/assessments/assessment-list';
import { FeedbackDashboardPage } from '@/pages/feedback/feedback-dashboard';
import { ReportsPage } from '@/pages/reports/reports';
import { SupportPage } from '@/pages/support/support-page';
import { AuditPage } from '@/pages/audit/audit-page';
import { SkillProgressPage } from '@/pages/progress/skill-progress';
import { CertificatesPage } from '@/pages/certificates/certificates-page';
import { RecognitionPage } from '@/pages/recognition/recognition-page';
import { NotFoundPage } from '@/pages/not-found';
import { useAuth } from '@/hooks/use-auth';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="students" element={<StudentListPage />} />
        <Route path="students/import" element={<StudentImportPage />} />
        <Route path="teachers" element={<TeacherListPage />} />
        <Route path="batches" element={<BatchListPage />} />
        <Route path="batches/allocate" element={<BatchAllocationPage />} />
        <Route path="curriculum" element={<CurriculumListPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="attendance" element={<AttendanceReportPage />} />
        <Route path="attendance/mark" element={<MarkAttendancePage />} />
        <Route path="assignments" element={<AssignmentListPage />} />
        <Route path="assessments" element={<AssessmentListPage />} />
        <Route path="feedback" element={<FeedbackDashboardPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="progress" element={<SkillProgressPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="recognition" element={<RecognitionPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};
