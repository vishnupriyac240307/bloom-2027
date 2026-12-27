import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';

export const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = usePlanner();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'error'
              ? AlertCircle
              : Info;
          const color =
            t.tone === 'success'
              ? 'text-[#329074]'
              : t.tone === 'error'
              ? 'text-[#c04d6c]'
              : t.tone === 'warning'
              ? 'text-[#b57a29]'
              : 'text-[var(--accent-strong)]';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="glass-strong pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-medium text-[var(--ink)] shadow-lg"
            >
              <Icon className={`h-4 w-4 shrink-0 ${color}`} />
              <span className="flex-1">{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
