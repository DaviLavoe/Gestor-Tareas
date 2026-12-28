import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore, type ToastTone } from '../hooks/toast.store';
import { cn } from '../utils/cn';

const styles: Record<ToastTone, string> = {
  success: 'border-[#0F766E]/25 text-[#0F766E]',
  error: 'border-[#DC2626]/25 text-[#B91C1C]',
  warning: 'border-[#D97706]/30 text-[#B45309]',
  info: 'border-[#E6E4DF] text-[#161614]',
};

const icons: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((item) => {
        const Icon = icons[item.tone];
        return (
          <div
            key={item.id}
            className={cn(
              'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white border shadow-lg animate-pop-in text-sm',
              styles[item.tone]
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-[#161614] text-xs font-medium flex-1">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Descartar aviso"
              className="text-[#9A9891] hover:text-[#161614] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
