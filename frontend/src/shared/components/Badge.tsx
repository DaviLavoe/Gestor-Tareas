import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

type Tone = 'neutral' | 'accent' | 'warning' | 'danger' | 'info';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-[#F1F0EC] text-[#52514C] border-[#E6E4DF]',
  accent: 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/20',
  warning: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
  danger: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/20',
  info: 'bg-[#1D4ED8]/10 text-[#1D4ED8] border-[#1D4ED8]/20',
};

interface BadgeProps {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border whitespace-nowrap',
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
