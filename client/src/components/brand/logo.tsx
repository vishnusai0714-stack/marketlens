import { Aperture } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <Link
      to="/"
      className={cn('group inline-flex items-center gap-3', className)}
      aria-label="MarketLens home"
    >
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-brand-400/25 bg-brand-400/10 text-brand-300 transition group-hover:border-brand-400/40 group-hover:bg-brand-400/15">
        <span
          className="absolute inset-0 rounded-xl bg-brand-400/10 blur-md transition group-hover:bg-brand-400/20"
          aria-hidden="true"
        />
        <Aperture className="relative h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">
            MarketLens
          </span>
          <span className="mt-1 text-[9px] font-medium tracking-[0.18em] text-muted/80 uppercase">
            BASIXERA TECH
          </span>
        </span>
      ) : null}
    </Link>
  );
}
