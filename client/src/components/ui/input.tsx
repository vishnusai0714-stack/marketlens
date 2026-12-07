import { ChevronDown } from 'lucide-react';
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '../../lib/utils';

/**
 * Bugatti form control: no box, no fill — only a 1px underline hairline.
 */
const CONTROL =
  'w-full appearance-none rounded-none border-0 border-b border-line-strong bg-transparent px-0 font-sans text-[15px] text-ink placeholder:text-stone transition-colors duration-200 focus:border-ink focus:outline-none disabled:cursor-not-allowed disabled:opacity-50';

const INVALID = 'border-warning-text focus:border-warning-text';

interface FieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function Field({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
  action,
}: FieldProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="label-mono text-muted">
          {label}
          {required ? <span className="ml-1.5 text-ink">*</span> : null}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p className="font-sans text-sm text-warning-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="font-sans text-sm leading-6 text-stone">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, 'h-11', invalid && INVALID, className)}
      {...props}
    />
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, 'min-h-32 resize-y py-3 leading-7', invalid && INVALID, className)}
      {...props}
    />
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export function Select({ className, invalid = false, children, ...props }: SelectProps) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        className={cn(CONTROL, 'h-11 cursor-pointer pr-8', invalid && INVALID, className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-1 h-3.5 w-3.5 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
}
