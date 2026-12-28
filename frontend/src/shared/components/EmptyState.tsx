import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="h-12 w-12 rounded-2xl bg-[#F1F0EC] border border-[#E6E4DF] flex items-center justify-center text-[#0F766E] mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#161614]">{title}</h3>
      <p className="text-sm text-[#64635E] mt-1 max-w-sm prose-cap">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
