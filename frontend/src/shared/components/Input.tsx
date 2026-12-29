import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, id, ...props }: InputProps) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={id} className="block text-xs font-medium text-[#161614]">
          {label}
        </label>
      ) : null}
      <input
        id={id}
        className={cn(
          'w-full h-10 sm:h-9 px-3 rounded-xl sm:rounded-lg border bg-white text-base sm:text-sm text-[#161614] placeholder:text-[#9A9891]',
          'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]',
          error ? 'border-[#DC2626]' : 'border-[#E6E4DF] hover:border-[#D3D0C7]',
          className
        )}
        {...props}
      />
      {error ? <p className="text-xs text-[#DC2626]">{error}</p> : null}
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, className, id, ...props }: TextareaProps) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={id} className="block text-xs font-medium text-[#161614]">
          {label}
        </label>
      ) : null}
      <textarea
        id={id}
        className={cn(
          'w-full px-3 py-2.5 sm:py-2 rounded-xl sm:rounded-lg border bg-white text-base sm:text-sm text-[#161614] placeholder:text-[#9A9891]',
          'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]',
          error ? 'border-[#DC2626]' : 'border-[#E6E4DF] hover:border-[#D3D0C7]',
          className
        )}
        {...props}
      />
      {error ? <p className="text-xs text-[#DC2626]">{error}</p> : null}
    </div>
  );
}
