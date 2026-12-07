import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'brand' | 'neutral' | 'outline' | 'muted' | 'danger';

/** Category tags carry no fill — mono, muted, wide-tracked. */
const VARIANTS: Record<BadgeVariant, string> = {
  brand: 'border-line-strong text-ink',
  neutral: 'border-line text-muted',
  outline: 'border-line text-muted',
  muted: 'border-transparent text-stone',
  danger: 'border-warning-text/50 text-warning-text',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border bg-transparent px-3 py-1 font-mono text-[9px] leading-none font-normal tracking-[0.2em] uppercase',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
