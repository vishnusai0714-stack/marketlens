import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'brand' | 'neutral' | 'outline' | 'muted' | 'danger';

const VARIANTS: Record<BadgeVariant, string> = {
  brand: 'border-brand-400/20 bg-brand-400/10 text-brand-200',
  neutral: 'border-white/10 bg-white/[0.05] text-ink-soft',
  outline: 'border-white/10 bg-transparent text-muted',
  muted: 'border-transparent bg-white/[0.04] text-muted',
  danger: 'border-rose-500/20 bg-rose-500/10 text-rose-200',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
