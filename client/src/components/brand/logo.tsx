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
      <Aperture
        className="h-[22px] w-[22px] shrink-0 text-ink transition group-hover:text-muted"
        strokeWidth={1.1}
        aria-hidden="true"
      />
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[15px] tracking-[0.28em] text-ink">MarketLens</span>
          <span className="mt-1.5 font-mono text-[8px] tracking-[0.3em] text-stone uppercase">
            BASIXERA TECH
          </span>
        </span>
      ) : null}
    </Link>
  );
}
