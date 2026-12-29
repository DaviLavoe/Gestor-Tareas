import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#161614]/40 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'w-full bg-white border border-[#E6E4DF] shadow-2xl overflow-hidden',
          'rounded-t-2xl sm:rounded-2xl animate-sheet-up sm:animate-pop-in',
          maxWidthClass
        )}
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1 w-9 rounded-full bg-[#D5D2CA]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 sm:py-4 border-b border-[#E6E4DF]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#161614] leading-snug">{title}</h2>
            {subtitle ? <p className="text-xs text-[#64635E] mt-0.5">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 -mr-1 rounded-lg text-[#64635E] hover:text-[#161614] hover:bg-[#F1F0EC] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[82dvh] sm:max-h-[78dvh] overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  );
}
