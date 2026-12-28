import { cn } from '../utils/cn';

interface AvatarProps {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md';
  title?: string;
  className?: string;
}

const sizeClasses = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-6 w-6 text-[11px]',
  md: 'h-8 w-8 text-xs',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, color = '#0F766E', size = 'sm', title, className }: AvatarProps) {
  return (
    <span
      title={title ?? name}
      style={{ backgroundColor: color }}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none ring-2 ring-white',
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
