import React from 'react';
import { AlertCircle, Calendar, CheckCircle2, Loader2, Menu, Sparkles } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { formatLongDate, getGreeting, getTodayKey } from '../../lib/dates';
import { NAV_ITEMS } from './Sidebar';
import { AnimatedNumber } from '../ui/AnimatedNumber';

interface TopBarProps {
  onOpenMobile: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobile }) => {
  const {
    activePage,
    setActivePage,
    state,
    totalPoints,
    levelInfo,
    saveState,
    lastSavedAt,
    saveError,
  } = usePlanner();
  const todayKey = getTodayKey();
  const pageMeta = NAV_ITEMS.find((n) => n.id === activePage);

  const savedLabel = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <header className="glass mb-5 flex items-center justify-between gap-3 rounded-[24px] px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="press-feedback flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/75 text-[var(--ink)] shadow-sm transition hover:bg-white lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-semibold text-[var(--ink)]">
              {pageMeta?.label ?? 'Today'}
            </span>
            <span className="hidden rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-strong)] sm:inline-flex">
              {getGreeting()}, {state.profile.name}
            </span>
          </div>
          <p className="flex items-center gap-1.5 truncate text-xs text-[var(--ink-muted)]">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span>{formatLongDate(todayKey)}</span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* Live Save State Indicator */}
        <button
          type="button"
          onClick={() => setActivePage('settings')}
          title={saveError || 'All changes are persisted automatically'}
          className={`hidden items-center gap-1.5 rounded-full border border-white/80 px-3 py-1.5 text-[11px] font-semibold md:inline-flex ${
            saveState === 'error'
              ? 'bg-[#fde6ef] text-[#a53e5f]'
              : saveState === 'saving'
              ? 'bg-[#fff4d6] text-[#8d661a]'
              : 'bg-white/65 text-[#2d7d63]'
          }`}
        >
          {saveState === 'error' ? (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Save error</span>
            </>
          ) : saveState === 'saving' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Saved{savedLabel ? ` · ${savedLabel}` : ''}</span>
            </>
          )}
        </button>

        {/* XP Pill */}
        <button
          type="button"
          onClick={() => setActivePage('achievements')}
          className="press-feedback hidden items-center gap-2 rounded-full border border-white/80 bg-white/65 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-white sm:flex"
          title="View XP, streaks & achievements"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          <AnimatedNumber value={totalPoints} suffix=" XP" className="font-num" />
          <span className="text-[var(--ink-muted)]">·</span>
          <span className="text-[var(--ink-soft)]">Lv {levelInfo.level}</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('settings')}
          className="press-feedback flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[var(--accent-soft)] text-sm font-semibold text-[var(--accent-strong)] shadow-sm transition hover:scale-105"
          title="Profile & Settings"
        >
          {state.profile.avatarDataUrl ? (
            <img
              src={state.profile.avatarDataUrl}
              alt={state.profile.name}
              className="h-full w-full object-cover"
            />
          ) : (
            state.profile.name.slice(0, 1).toUpperCase() || 'B'
          )}
        </button>
      </div>
    </header>
  );
};
