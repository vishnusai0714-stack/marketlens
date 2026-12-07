import { cn, initials } from '../../lib/utils';

const SIZES = {
  sm: 'h-8 w-8 text-[9px]',
  md: 'h-10 w-10 text-[10px]',
  lg: 'h-14 w-14 text-[12px]',
  xl: 'h-16 w-16 text-[13px]',
};

interface AvatarProps {
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-none border border-line-strong bg-surface font-mono tracking-[0.14em] text-ink-soft',
        SIZES[size],
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
