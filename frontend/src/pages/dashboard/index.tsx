import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { VendorDashboard } from './vendor-dashboard';
import { CollegeDashboard } from './college-dashboard';
import { TeacherDashboard } from './teacher-dashboard';
import { StudentDashboard } from './student-dashboard';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  switch (user?.role) {
    case 'COLLEGE_ADMIN':
      return <CollegeDashboard />;
    case 'TEACHER':
      return <TeacherDashboard />;
    case 'STUDENT':
      return <StudentDashboard />;
    case 'VENDOR_ADMIN':
    default:
      return <VendorDashboard />;
  }
};
