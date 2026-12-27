import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartPulse,
  Printer,
  RefreshCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { formatINR, getDaysInMonth, getMonthKey, MONTH_NAMES, MONTH_SHORT } from '../lib/dates';
import { createEmptyMonthlyReset } from '../lib/seed';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressRing } from '../components/ui/ProgressRing';

export const MonthlyResetPage: React.FC = () => {
  const { state, updateMonthlyReset, pushToast } = usePlanner();
  const [selectedMonth, setSelectedMonth] = useState(1);

  const monthKey = getMonthKey(2027, selectedMonth);
  const resetData =
    state.monthlyResets[monthKey] ?? createEmptyMonthlyReset(selectedMonth, 2027);

  // Auto-computed real metrics from user's logged data for this month
  const stats = useMemo(() => {
    const daysCount = getDaysInMonth(2027, selectedMonth - 1);
    const entries = Object.values(state.dailyEntries).filter((e) =>
      e.date.startsWith(monthKey)
    );
    const totalHabitChecks = entries.reduce(
      (sum, e) => sum + (e.completedHabitIds?.length || 0),
      0
    );
    const maxHabitChecks = Math.max(1, state.habits.length * daysCount);
    const habitPct = Math.min(100, Math.round((totalHabitChecks / maxHabitChecks) * 100));

    const monthTxs = state.transactions.filter((t) => t.date.startsWith(monthKey));
    const income = monthTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = monthTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const savings = monthTxs
      .filter((t) => t.type === 'savings')
      .reduce((s, t) => s + t.amount, 0);

    const loggedHealth = entries.filter(
      (e) => e.waterGlasses > 0 || e.sleepHours > 0 || e.exerciseMinutes > 0 || e.steps > 0
    );
    const avgWater = loggedHealth.length
      ? (entries.reduce((s, e) => s + e.waterGlasses, 0) / loggedHealth.length).toFixed(1)
      : '0';
    const avgSleep = loggedHealth.length
      ? (entries.reduce((s, e) => s + e.sleepHours, 0) / loggedHealth.length).toFixed(1)
      : '0';
    const exerciseMins = entries.reduce((s, e) => s + (e.exerciseMinutes || 0), 0);
    const monthTasks = state.tasks.filter((t) => t.date.startsWith(monthKey));
    const tasksDone = monthTasks.filter((t) => t.completed).length;

    return {
      totalHabitChecks,
      habitPct,
      income,
      expense,
      savings,
      avgWater,
      avgSleep,
      exerciseMins,
      tasksDone,
      tasksTotal: monthTasks.length,
      moodLoggedDays: entries.filter((e) => e.mood !== null).length,
    };
  }, [monthKey, selectedMonth, state.dailyEntries, state.habits.length, state.tasks, state.transactions]);

  const fields: {
    key: keyof Omit<typeof resetData, 'month' | 'year' | 'updatedAt'>;
    label: string;
    placeholder: string;
  }[] = [
    {
      key: 'goalsAchieved',
      label: 'Goals Achieved',
      placeholder: 'Which milestones moved forward in PSGR prep, Data Analytics, or habits?',
    },
    {
      key: 'wins',
      label: 'Wins & Proud Moments',
      placeholder: 'Celebrate both loud wins and quiet consistency...',
    },
    {
      key: 'challenges',
      label: 'Challenges Faced',
      placeholder: 'Where did energy dip, college get busy, or scrolling creep in?',
    },
    {
      key: 'lessonsLearned',
      label: 'Lessons Learned',
      placeholder: 'What gently shifted your perspective this month?',
    },
    {
      key: 'unfinishedTasks',
      label: 'Unfinished Tasks to Release or Carry',
      placeholder: 'List anything pending — decide kindly what truly matters next.',
    },
    {
      key: 'nextMonthPriorities',
      label: "Next Month's Priorities",
      placeholder: 'Choose 3 calm, high-impact intentions for the month ahead.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Month Tabs */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              Monthly Reset &amp; Reflection
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Twelve gentle checkpoints to pause, honor your effort, and step softly into next month.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              window.print();
              pushToast('Opened print view for your monthly report.', 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--accent)]" />
            Print Report
          </button>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
          {MONTH_SHORT.map((label, idx) => {
            const mNum = idx + 1;
            const active = selectedMonth === mNum;
            const mk = getMonthKey(2027, mNum);
            const hasContent = Boolean(state.monthlyResets[mk]?.updatedAt);
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedMonth(mNum)}
                className={`relative rounded-2xl py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-white shadow-sm'
                    : 'bg-white/60 text-[var(--ink-soft)] hover:bg-white'
                }`}
              >
                {label}
                {hasContent && !active && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Beautiful Monthly Progress Report */}
      <GlassCard className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
              <RefreshCw className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                {MONTH_NAMES[selectedMonth - 1]} 2027 Report
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Automatically compiled from your live tasks, habits, health &amp; INR finances
              </p>
            </div>
          </div>
          {resetData.updatedAt && (
            <span className="rounded-full bg-[#e0f6ee] px-3 py-1 text-[11px] font-semibold text-[#256b5a]">
              Saved {new Date(resetData.updatedAt).toLocaleDateString('en-IN')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Habit Consistency */}
          <div className="flex items-center gap-4 rounded-2xl border border-white/80 bg-white/60 p-4">
            <ProgressRing value={stats.habitPct} size={78} strokeWidth={7} sublabel="habits" />
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                Habit Consistency
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                {stats.totalHabitChecks} check-ins
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Tasks: {stats.tasksDone}/{stats.tasksTotal} · Moods: {stats.moodLoggedDays}d
              </p>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <Wallet className="h-3.5 w-3.5 text-[#3c9a7d]" />
              Financial Summary
            </p>
            <div className="mt-2.5 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Income</span>
                <span className="font-num font-bold text-[#2b7a62]">{formatINR(stats.income)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Expenses</span>
                <span className="font-num font-bold text-[#a64263]">{formatINR(stats.expense)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Saved</span>
                <span className="font-num font-bold text-[#664ca4]">{formatINR(stats.savings)}</span>
              </div>
            </div>
          </div>

          {/* Health Summary */}
          <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <HeartPulse className="h-3.5 w-3.5 text-[#4a85b8]" />
              Health Summary
            </p>
            <div className="mt-2.5 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Avg Water</span>
                <span className="font-num font-bold text-[var(--ink)]">{stats.avgWater} glasses</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Avg Sleep</span>
                <span className="font-num font-bold text-[var(--ink)]">{stats.avgSleep} hrs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Movement</span>
                <span className="font-num font-bold text-[var(--ink)]">{stats.exerciseMins} mins</span>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Reflection Prompts */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <GlassCard key={f.key} className="p-5">
            <label className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-[var(--ink)]">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              {f.label}
            </label>
            <textarea
              value={resetData[f.key]}
              onChange={(e) => updateMonthlyReset(selectedMonth, { [f.key]: e.target.value })}
              rows={4}
              placeholder={f.placeholder}
              className="bloom-input w-full rounded-2xl p-3.5 text-sm leading-relaxed"
            />
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
