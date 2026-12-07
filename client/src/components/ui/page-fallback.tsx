import { Loader2 } from 'lucide-react';

export function PageFallback() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
      <p className="text-xs text-muted">Loading workspace…</p>
    </div>
  );
}
