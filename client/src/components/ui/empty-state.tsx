import { AlertTriangle, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
      <div className="mb-6 grid h-12 w-12 place-items-center border border-line-strong text-ink">
        <Icon className="h-4 w-4" strokeWidth={1.2} aria-hidden="true" />
      </div>
      <h3 className="font-display text-[19px] leading-[1.3] text-ink">{title}</h3>
      <p className="mt-2 max-w-sm font-sans text-[15px] leading-7 text-muted">{description}</p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon={AlertTriangle}
      title={title}
      description={message}
      action={
        onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full border border-white/70 px-6 py-3 font-mono text-[10px] tracking-[0.22em] text-ink uppercase transition hover:border-white hover:bg-white/10"
          >
            Try again
          </button>
        ) : undefined
      }
      className={className}
    />
  );
}
