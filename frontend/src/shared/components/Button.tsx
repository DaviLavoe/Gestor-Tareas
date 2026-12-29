import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-[#0F766E] text-white [@media(hover:hover)]:hover:bg-[#0D615B] border border-transparent shadow-[0_1px_2px_rgba(15,118,110,0.22)]',
  secondary:
    'bg-white text-[#161614] border border-[#E6E4DF] [@media(hover:hover)]:hover:bg-[#F0EFEA] [@media(hover:hover)]:hover:border-[#D3D0C7] shadow-[0_1px_1px_rgba(22,22,20,0.03)]',
  ghost:
    'bg-transparent text-[#64635E] [@media(hover:hover)]:hover:text-[#161614] [@media(hover:hover)]:hover:bg-[#F0EFEA] border border-transparent',
  danger:
    'bg-[#DC2626] text-white [@media(hover:hover)]:hover:bg-[#B91C1C] border border-transparent',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-2.5 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-3.5 text-sm rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium select-none transition-all duration-150 ease-out cursor-pointer',
        'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/35',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}
