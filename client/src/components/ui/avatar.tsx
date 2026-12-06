import { cn, avatarTone, initials } from '../../lib/utils';

const SIZES = {
  sm: 'h-8 w-8 rounded-lg text-[11px]',
  md: 'h-10 w-10 rounded-xl text-xs',
  lg: 'h-14 w-14 rounded-2xl text-base',
  xl: 'h-16 w-16 rounded-2xl text-lg',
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
        'grid shrink-0 place-items-center bg-gradient-to-br font-display font-semibold tracking-wide ring-1',
        SIZES[size],
        avatarTone(name),
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
