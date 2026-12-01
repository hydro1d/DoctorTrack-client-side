import { cn, getAvatarTint, getInitials } from '@/lib/utils';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-[11px] rounded-full',
  md: 'h-9 w-9 text-xs rounded-full',
  lg: 'h-14 w-14 text-lg rounded-full',
};

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center border font-heading font-semibold tracking-tight select-none',
        getAvatarTint(name),
        sizeMap[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
