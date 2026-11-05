import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  BookOpen,
  CheckSquare,
  FileText,
  Award,
  MessageSquare,
  BarChart3,
  School,
  Layers,
  Settings,
  ShieldCheck
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, hasRole } = useAuth();

  const isVendor = hasRole('VENDOR_ADMIN');
  const isCollege = hasRole('COLLEGE_ADMIN');
  const isTeacher = hasRole('TEACHER');
  const isStudent = hasRole('STUDENT');

  const navItems = [
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      visible: true,
    },
    {
      title: 'Students',
      href: '/students',
      icon: GraduationCap,
      visible: isVendor || isCollege || isTeacher,
    },
    {
      title: 'Teachers',
      href: '/teachers',
      icon: Users,
      visible: isVendor || isCollege,
    },
    {
      title: 'Batches',
      href: '/batches',
      icon: Layers,
      visible: isVendor || isCollege || isTeacher,
    },
    {
      title: 'Curriculum',
      href: '/curriculum',
      icon: BookOpen,
      visible: true,
    },
    {
      title: 'Timetable',
      href: '/timetable',
      icon: Calendar,
      visible: true,
    },
    {
      title: 'Attendance',
      href: '/attendance',
      icon: CheckSquare,
      visible: isVendor || isCollege || isTeacher,
    },
    {
      title: 'Assignments',
      href: '/assignments',
      icon: FileText,
      visible: true,
    },
    {
      title: 'Assessments',
      href: '/assessments',
      icon: Award,
      visible: true,
    },
    {
      title: 'Feedback',
      href: '/feedback',
      icon: MessageSquare,
      visible: true,
    },
    {
      title: 'Reports',
      href: '/reports',
      icon: BarChart3,
      visible: isVendor || isCollege,
    },
  ];

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 w-64 border-r bg-card transition-transform duration-300 ease-in-out md:static md:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-lg shadow-sm">
          P
        </div>
        <div>
          <h2 className="font-bold text-base tracking-tight leading-none text-foreground">PTMS Portal</h2>
          <span className="text-xs text-muted-foreground font-medium">Placement Training</span>
        </div>
      </div>

      <div className="flex flex-col justify-between h-[calc(100vh-4rem)] p-4">
        <nav className="space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
        </nav>

        <div className="border-t pt-4">
          <div className="rounded-lg bg-muted/60 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold capitalize">
                {user?.role?.replace('_', ' ').toLowerCase() || 'User'}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
