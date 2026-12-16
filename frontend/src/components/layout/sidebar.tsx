import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { roleLabel } from '@/lib/constants';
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
  Layers,
  ShieldCheck,
  LifeBuoy,
  ScrollText,
  TrendingUp,
  BadgeCheck,
  Trophy,
  Upload,
  type LucideIcon,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const overview = (title: string): NavItem => ({ title, href: '/dashboard', icon: LayoutDashboard });

const trainerMenu: NavGroup[] = [
  { label: 'Workspace', items: [overview('Overview')] },
  {
    label: 'Teaching',
    items: [
      { title: 'My schedule', href: '/timetable', icon: Calendar },
      { title: 'My batches', href: '/batches', icon: Layers },
      { title: 'Attendance', href: '/attendance', icon: CheckSquare },
    ],
  },
  {
    label: 'Learning',
    items: [
      { title: 'Curriculum', href: '/curriculum', icon: BookOpen },
      { title: 'Assignments', href: '/assignments', icon: FileText },
      { title: 'Assessments', href: '/assessments', icon: Award },
    ],
  },
  {
    label: 'Students',
    items: [
      { title: 'Students', href: '/students', icon: GraduationCap },
      { title: 'Feedback', href: '/feedback', icon: MessageSquare },
      { title: 'Recognition', href: '/recognition', icon: Trophy },
    ],
  },
  { label: 'Insights', items: [{ title: 'Reports', href: '/reports', icon: BarChart3 }] },
  { label: 'Communication', items: [{ title: 'Support', href: '/support', icon: LifeBuoy }] },
];

const studentMenu: NavGroup[] = [
  { label: 'Home', items: [overview('Overview')] },
  {
    label: 'My learning',
    items: [
      { title: 'Timetable', href: '/timetable', icon: Calendar },
      { title: 'Curriculum', href: '/curriculum', icon: BookOpen },
      { title: 'Assignments', href: '/assignments', icon: FileText },
      { title: 'Assessments', href: '/assessments', icon: Award },
      { title: 'Attendance', href: '/attendance', icon: CheckSquare },
      { title: 'Feedback', href: '/feedback', icon: MessageSquare },
    ],
  },
  {
    label: 'My development',
    items: [
      { title: 'My progress', href: '/progress', icon: TrendingUp },
      { title: 'Recognition', href: '/recognition', icon: Trophy },
      { title: 'Certificates', href: '/certificates', icon: BadgeCheck },
    ],
  },
  { label: 'Communication', items: [{ title: 'Support', href: '/support', icon: LifeBuoy }] },
];

const adminMenu: NavGroup[] = [
  { label: 'Workspace', items: [overview('Overview')] },
  {
    label: 'Programme',
    items: [
      { title: 'Curriculum', href: '/curriculum', icon: BookOpen },
      { title: 'Batches', href: '/batches', icon: Layers },
    ],
  },
  {
    label: 'People',
    items: [
      { title: 'Students', href: '/students', icon: GraduationCap },
      { title: 'Trainers', href: '/teachers', icon: Users },
      { title: 'Import students', href: '/students/import', icon: Upload },
    ],
  },
  {
    label: 'Delivery',
    items: [
      { title: 'Timetable', href: '/timetable', icon: Calendar },
      { title: 'Attendance', href: '/attendance', icon: CheckSquare },
    ],
  },
  {
    label: 'Learning',
    items: [
      { title: 'Assignments', href: '/assignments', icon: FileText },
      { title: 'Assessments', href: '/assessments', icon: Award },
      { title: 'Feedback', href: '/feedback', icon: MessageSquare },
    ],
  },
  {
    label: 'Insights',
    items: [
      { title: 'Reports', href: '/reports', icon: BarChart3 },
      { title: 'Recognition', href: '/recognition', icon: Trophy },
      { title: 'Certificates', href: '/certificates', icon: BadgeCheck },
    ],
  },
  {
    label: 'Administration',
    items: [
      { title: 'Audit', href: '/audit', icon: ScrollText },
      { title: 'Support', href: '/support', icon: LifeBuoy },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, hasRole } = useAuth();
  const menu = hasRole('TEACHER')
    ? trainerMenu
    : hasRole('STUDENT')
      ? studentMenu
      : adminMenu;
  const workspace = hasRole('TEACHER')
    ? 'Teaching workspace'
    : hasRole('STUDENT')
      ? 'My learning'
      : 'Admin workspace';

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex h-screen w-[248px] flex-col border-r bg-card transition-transform duration-300 ease-in-out md:sticky md:top-0 md:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">
          P
        </div>
        <div>
          <h2 className="text-base font-bold leading-none tracking-tight text-foreground">PTMS Portal</h2>
          <span className="text-xs font-medium text-brown">Placement Training</span>
        </div>
      </div>
      <div className="h-0.5 bg-brown/70" />
      <p className="px-6 pt-3 text-xs font-semibold text-brown">{workspace}</p>

      <div className="flex min-h-0 flex-1 flex-col p-4">
        <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          {menu.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1 text-xs font-bold tracking-wide text-brown">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      end
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-secondary text-primary shadow-[inset_3px_0_0_0_hsl(var(--primary))]'
                            : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 border-t pt-4">
          <div className="rounded-lg bg-muted/60 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold capitalize">
                {roleLabel(user?.role)}
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
