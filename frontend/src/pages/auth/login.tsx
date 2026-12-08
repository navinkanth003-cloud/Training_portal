import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { GraduationCap, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiClient, getErrorMessage } from '@/lib/axios';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Admin@123');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="h-6 w-6" />
          </div>
          <CardTitle className="text-[26px] font-bold tracking-tight">PTMS Portal</CardTitle>
          <CardDescription>
            Placement Training Management System — Communication Skills Programme
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@ptms.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button type="button" className="text-xs text-primary hover:underline" onClick={() => setShowReset(true)}>
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </Button>

            <div className="w-full border-t pt-4 text-center">
              <p className="text-xs text-muted-foreground mb-2">Quick demo accounts. Password for every button below: Admin@123</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                <Button type="button" variant="outline" size="sm" className="text-xs h-7" onClick={() => fillDemo('admin@ptms.com')}>
                  Admin
                </Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-7" onClick={() => fillDemo('teacher@ptms.com')}>
                  Trainer
                </Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-7" onClick={() => fillDemo('aarav.sharma@ptms.com')}>
                  Student
                </Button>
              </div>
            </div>
          </CardFooter>
        </form>
      </Card>

      <Dialog open={showReset} onOpenChange={setShowReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Ask for a one-time code. Outbound email is not configured, so a valid account sees the code here. It expires in 15 minutes and works once.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Email</Label>
            <Input value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} />
            <Button type="button" variant="outline" onClick={async () => {
              setResetMessage('');
              try {
                const response = await apiClient.post('/auth/forgot-password', { email: resetEmail });
                const data = response.data?.data;
                setResetCode(data?.resetCode || '');
                setResetMessage(data?.message || 'Request sent.');
              } catch (err) {
                setResetMessage(getErrorMessage(err));
              }
            }}>Send code</Button>
            <Label>Code</Label>
            <Input value={resetCode} onChange={(event) => setResetCode(event.target.value)} />
            <Label>New password</Label>
            <Input type="password" value={resetPasswordValue} onChange={(event) => setResetPasswordValue(event.target.value)} />
            {resetMessage && <p className="text-sm">{resetMessage}</p>}
          </div>
          <DialogFooter>
            <Button type="button" onClick={async () => {
              setResetMessage('');
              try {
                await apiClient.post('/auth/reset-password', { email: resetEmail, code: resetCode, newPassword: resetPasswordValue });
                setPassword(resetPasswordValue);
                setEmail(resetEmail);
                setShowReset(false);
              } catch (err) {
                setResetMessage(getErrorMessage(err));
              }
            }}>Update password</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
