import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Menu, LogOut, User as UserIcon, Bell } from 'lucide-react';
import { apiGet, apiSend, getErrorMessage } from '@/lib/api';
import { roleLabel } from '@/lib/constants';

interface TopbarProps {
  onToggleSidebar: () => void;
}

interface Notice {
  id: string;
  title: string;
  message: string;
  readAt?: string | null;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [bellError, setBellError] = useState('');

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U'
    : 'U';
  const unread = notices.filter((item) => !item.readAt).length;

  const loadNotices = async () => {
    try {
      const rows = await apiGet<Notice[]>('/notifications');
      setNotices(rows ?? []);
      setBellError('');
    } catch (error) {
      setBellError(getErrorMessage(error));
    }
  };

  useEffect(() => {
    if (user) loadNotices();
  }, [user]);

  const markRead = async (id: string) => {
    await apiSend('put', `/notifications/${id}/read`);
    setNotices((current) => current.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)));
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b bg-card px-4 md:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          className="md:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <span className="text-sm font-semibold text-foreground md:hidden">PTMS</span>
      </div>

      <div className="flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative text-muted-foreground" aria-label="Notifications" onClick={loadNotices}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {bellError && <p className="px-2 py-1 text-xs text-destructive">{bellError}</p>}
            {notices.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">No notifications yet.</p>}
            {notices.slice(0, 6).map((item) => (
              <DropdownMenuItem key={item.id} className="flex flex-col items-start gap-1" onClick={() => markRead(item.id)}>
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground whitespace-normal">{item.message}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-semibold leading-none">
                  {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'User'}
                </p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer" onClick={() => setProfileOpen(true)}>
              <UserIcon className="mr-2 h-4 w-4" />
              <span>My Profile</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>My profile</DialogTitle>
            <DialogDescription>This is the account currently signed in.</DialogDescription>
          </DialogHeader>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Name</dt><dd>{user?.firstName} {user?.lastName}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Email</dt><dd>{user?.email}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Role</dt><dd>{roleLabel(user?.role)}</dd></div>
          </dl>
          <div className="grid gap-2 border-t pt-3">
            <Label>Current password</Label>
            <Input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
            <Label>New password</Label>
            <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
            {passwordMessage && <p className="text-sm">{passwordMessage}</p>}
            <Button onClick={async () => {
              setPasswordMessage('');
              try {
                await apiSend('post', '/auth/change-password', { currentPassword, newPassword });
                setPasswordMessage('Password updated. Use it the next time you sign in.');
                setCurrentPassword('');
                setNewPassword('');
              } catch (err) {
                setPasswordMessage(getErrorMessage(err));
              }
            }}>Change password</Button>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
};
