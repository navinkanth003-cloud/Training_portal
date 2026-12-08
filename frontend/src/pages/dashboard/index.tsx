import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { VendorDashboard } from './vendor-dashboard';
import { TeacherDashboard } from './teacher-dashboard';
import { StudentDashboard } from './student-dashboard';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  switch (user?.role) {
    case 'TEACHER':
      return <TeacherDashboard />;
    case 'STUDENT':
      return <StudentDashboard />;
    case 'COLLEGE_ADMIN':
    case 'VENDOR_ADMIN':
    default:
      return <VendorDashboard />;
  }
};
