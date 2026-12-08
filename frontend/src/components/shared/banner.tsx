import { Alert, AlertDescription } from '@/components/ui/alert';

export function Banner({ error, notice }: { error?: string | null; notice?: string | null }) {
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }
  if (notice) {
    return (
      <Alert className="border-primary/20 bg-secondary text-foreground">
        <AlertDescription>{notice}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
