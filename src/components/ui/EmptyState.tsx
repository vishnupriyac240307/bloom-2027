import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 px-6 py-10 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 text-[var(--accent)] shadow-sm">
      <Icon className="h-5 w-5" />
    </div>
    <h4 className="font-display text-base font-medium text-[var(--ink)]">{title}</h4>
    <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
