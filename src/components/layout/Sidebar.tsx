import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  CalendarDays,
  Cloud,
  CloudOff,
  Compass,
  Grid3x3,
  HeartPulse,
  LayoutDashboard,
  PenTool,
  RefreshCw,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { PageId } from '../../types/planner';
import { usePlanner } from '../../context/PlannerContext';

export const NAV_ITEMS: { id: PageId; label: string; icon: React.FC<{ className?: string }>; badge?: string }[] = [
  { id: 'today', label: 'Today', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'finances', label: 'Finances', icon: Wallet },
  { id: 'content', label: 'Content', icon: PenTool },
  { id: 'vision', label: 'Vision Board', icon: Compass },
  { id: 'dots', label: 'Year in Dots', icon: Grid3x3 },
  { id: 'analytics', label: 'Progress', icon: BarChart3 },
  { id: 'achievements', label: 'Rewards', icon: Award },
  { id: 'reset', label: 'Monthly Reset', icon: RefreshCw },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SidebarContent: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const { activePage, setActivePage, state, syncStatus, user, levelInfo, totalPoints } = usePlanner();

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onNavigate?.();
  };

  return (
    <div className="flex h-full flex-col p-3.5">
      {/* Brand Header */}
      <div className="mb-2.5 flex items-center gap-2.5 px-1.5 pt-0.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-sm"
          style={{
            background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)',
          }}
        >
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-semibold tracking-tight text-[var(--ink)]">
              BLOOM
            </span>
            <span className="font-num text-sm font-bold text-[var(--accent-strong)]">2027</span>
          </div>
          <p className="truncate text-[11px] font-medium text-[var(--ink-muted)]">
            {state.profile.tagline}
          </p>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto pr-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[12.5px] font-medium transition ${
                active
                  ? 'text-[var(--ink)]'
                  : 'text-[var(--ink-soft)] hover:bg-white/45 hover:text-[var(--ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bloomActiveNav"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-xl border border-white/90 bg-white/80 shadow-[0_6px_18px_-8px_rgba(116,80,126,0.22)]"
                />
              )}
              <span
                className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-lg transition ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                    : 'bg-white/40 text-[var(--ink-muted)] group-hover:bg-white/75 group-hover:text-[var(--accent)]'
                }`}
              >
                <Icon className="h-[14px] w-[14px]" />
              </span>
              <span className="relative z-10 flex-1 truncate">{item.label}</span>
              {active && (
                <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Level Card + Sync Status Footer */}
      <div className="mt-3 space-y-2">
        <div className="glass-subtle rounded-2xl p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--ink)]">
              Lv. {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="font-num font-bold text-[var(--accent-strong)]">{totalPoints} XP</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }}
              initial={{ width: 0 }}
              animate={{ width: `${levelInfo.progressPct}%` }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="mt-1.5 text-[10.5px] text-[var(--ink-muted)]">
            {levelInfo.xpNeededForNext - levelInfo.xpIntoLevel} XP to Level {levelInfo.level + 1}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className="flex w-full items-center gap-2 rounded-2xl border border-white/60 bg-white/45 px-3 py-2 text-[11.5px] font-medium text-[var(--ink-soft)] transition hover:bg-white/75"
        >
          {user && syncStatus === 'synced' ? (
            <>
              <Cloud className="h-3.5 w-3.5 text-[#3c9a7d]" />
              <span className="truncate">Cloud synced · Supabase</span>
            </>
          ) : user && syncStatus === 'syncing' ? (
            <>
              <Cloud className="h-3.5 w-3.5 animate-pulse text-[var(--accent)]" />
              <span className="truncate">Syncing to Supabase...</span>
            </>
          ) : (
            <>
              <CloudOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span className="truncate">Saved locally (offline-ready)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-[262px] shrink-0 lg:block">
        <div className="glass sticky top-4 h-[calc(100vh-2rem)] rounded-[30px]">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-[#3d2e47]/30 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="glass-strong relative z-10 h-full w-[280px] rounded-r-[30px]"
            >
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[var(--ink-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={onCloseMobile} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
