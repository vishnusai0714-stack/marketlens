import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

/**
 * Bugatti CTA: pill, transparent fill, 1px white outline, mono uppercase label.
 * There is no filled primary button in this system.
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border border-white/70 text-ink hover:border-white hover:bg-white/10',
  secondary: 'border border-line-strong text-muted hover:border-white/40 hover:text-ink',
  ghost: 'text-muted hover:text-ink',
  danger: 'border border-warning-text/60 text-warning-text hover:bg-warning-text/10',
  'danger-ghost': 'text-warning-text hover:text-ink',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-2 px-4 text-[10px]',
  md: 'h-11 gap-2 px-6 text-[11px]',
  lg: 'h-12 gap-2.5 px-8 text-[11px]',
  icon: 'h-10 w-10',
  'icon-sm': 'h-8 w-8',
};

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-mono font-normal uppercase tracking-[0.22em] transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant,
  size,
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
