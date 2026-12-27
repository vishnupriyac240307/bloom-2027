import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Lock,
  Sparkles,
  Sprout,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ACHIEVEMENTS } from '../lib/gamification';
import {
  computeHabitStreak,
  computeJournalStats,
  computeLongestHabitStreak,
  computeMonthlyHabitRate,
  computeWeeklyHabitRate,
  getTodayKey,
} from '../lib/dates';
import { GlassCard } from '../components/ui/GlassCard';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';

const ICON_MAP = {
  sprout: Sprout,
  flame: Flame,
  star: Star,
  trophy: Trophy,
  book: BookOpen,
  check: CheckCircle2,
  target: Target,
  sparkles: Sparkles,
};

export const AchievementsPage: React.FC = () => {
  const { state, totalPoints, levelInfo } = usePlanner();
  const todayKey = getTodayKey();
  const journalStats = useMemo(() => computeJournalStats(state.dailyEntries, todayKey), [state.dailyEntries, todayKey]);

  const evaluatedAchievements = useMemo(() => {
    return ACHIEVEMENTS.map((def) => {
      const res = def.evaluate(state);
      const unlockedAt = state.unlockedAchievements[def.id] || null;
      return {
        ...def,
        current: res.current,
        unlocked: res.unlocked || Boolean(unlockedAt),
        unlockedAt,
        pct: Math.min(100, Math.round((res.current / def.target) * 100)),
      };
    });
  }, [state]);

  const unlockedCount = evaluatedAchievements.filter((a) => a.unlocked).length;

  const habitRows = useMemo(() => {
    return state.habits.map((h) => {
      const current = computeHabitStreak(h.id, state.dailyEntries, todayKey);
      const longest = computeLongestHabitStreak(h.id, state.dailyEntries);
      const weekly = computeWeeklyHabitRate(h.id, state.dailyEntries, todayKey);
      const monthly = computeMonthlyHabitRate(h.id, state.dailyEntries, 2027, 1);
      return { ...h, current, longest, weekly, monthly };
    });
  }, [state.dailyEntries, state.habits, todayKey]);

  const recentXpEvents = useMemo(() => {
    return Object.values(state.xpLedger ?? {})
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 14);
  }, [state.xpLedger]);

  return (
    <div className="space-y-5">
      {/* XP & Progressive Level Hero */}
      <GlassCard className="p-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] text-white shadow-md"
              style={{ background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)' }}
            >
              <Award className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
                Level {levelInfo.level} · {levelInfo.title}
              </p>
              <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
                <AnimatedNumber value={totalPoints} suffix=" XP" />
              </h1>
              <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
                {unlockedCount} of {ACHIEVEMENTS.length} achievements unlocked · Journal streak:{' '}
                <strong className="text-[var(--ink)]">{journalStats.currentStreak}d</strong> ({journalStats.totalDays}/30 days)
              </p>
            </div>
          </div>

          <div className="w-full max-w-sm rounded-2xl bg-white/60 p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--ink)]">Progress to Level {levelInfo.level + 1}</span>
              <span className="font-num text-[var(--accent-strong)]">
                {levelInfo.xpIntoLevel} / {levelInfo.xpNeededForNext} XP
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/85">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }}
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPct}%` }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="mt-1.5 text-[10.5px] text-[var(--ink-muted)]">
              Each level requires +50 more XP than the previous. Zero duplicate XP awards allowed.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Achievements Gallery */}
      <GlassCard className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              Achievements Gallery
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Badges unlock automatically from genuine streaks, tasks, milestones &amp; journaling.
            </p>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-num text-xs font-bold text-[var(--accent-strong)]">
            {unlockedCount}/{ACHIEVEMENTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {evaluatedAchievements.map((ach, idx) => {
            const Icon = ICON_MAP[ach.icon];
            return (
              <motion.div
                key={ach.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`relative flex flex-col rounded-[24px] border p-4 transition ${
                  ach.unlocked
                    ? 'badge-unlocked-glow border-white bg-white/85'
                    : 'border-white/60 bg-white/40 opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: ach.unlocked ? ach.bg : 'rgba(220,210,230,0.45)',
                      color: ach.unlocked ? ach.accent : '#8d8099',
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  {ach.unlocked ? (
                    <span className="rounded-full bg-[#e0f6ee] px-2.5 py-0.5 text-[10px] font-semibold text-[#256b5a]">
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)]">
                      <Lock className="h-2.5 w-2.5" />
                      Locked
                    </span>
                  )}
                </div>

                <h3 className="font-display mt-3 text-base font-semibold text-[var(--ink)]">
                  {ach.title}
                </h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                  {ach.description}
                </p>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[10.5px] font-semibold text-[var(--ink-muted)]">
                    <span>
                      {ach.current} / {ach.target}
                    </span>
                    <span className="font-num">{ach.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: ach.unlocked ? ach.accent : '#c5b8d4' }}
                      initial={{ width: 0 }}
                      animate={{ width: `${ach.pct}%` }}
                      transition={{ duration: 0.6 }}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </GlassCard>

      {/* Bottom Row: Habit Streak Analytics + Deduplicated XP Ledger */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Habit Streak Breakdown
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Current streak, longest streak, weekly rate (7d), and monthly consistency (Jan 2027)
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--glass-border-inner)] text-[10.5px] uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="pb-2.5 font-semibold">Habit</th>
                  <th className="pb-2.5 text-center font-semibold">Current</th>
                  <th className="pb-2.5 text-center font-semibold">Longest</th>
                  <th className="pb-2.5 text-center font-semibold">Weekly</th>
                  <th className="pb-2.5 text-right font-semibold">Monthly</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border-inner)]/50">
                {habitRows.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 font-medium text-[var(--ink)]">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: h.color }} />
                        {h.title}
                      </span>
                    </td>
                    <td className="py-3 text-center font-num font-bold text-[var(--accent-strong)]">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5" />
                        {h.current}d
                      </span>
                    </td>
                    <td className="py-3 text-center font-num font-semibold text-[var(--ink)]">
                      {h.longest}d
                    </td>
                    <td className="py-3 text-center font-num text-[var(--ink-soft)]">
                      {h.weekly.pct}% ({h.weekly.completed}/7)
                    </td>
                    <td className="py-3 text-right font-num font-semibold text-[var(--ink)]">
                      {h.monthly.pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Verified XP Ledger
          </h2>
          <p className="mb-3 text-xs text-[var(--ink-muted)]">
            Each completion event gets a unique key to prevent duplicate XP awards.
          </p>
          {recentXpEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 p-8 text-center">
              <Sparkles className="mx-auto mb-2 h-5 w-5 text-[var(--accent)] opacity-70" />
              <p className="text-xs text-[var(--ink-muted)]">
                Complete a habit, task, or journal reflection to record your first XP event.
              </p>
            </div>
          ) : (
            <ul className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {recentXpEvents.map((ev) => (
                <li
                  key={ev.key}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/60 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-[var(--ink)]">{ev.label}</span>
                  <span className="font-num shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-bold text-[var(--accent-strong)]">
                    +{ev.amount} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>
    </div>
  );
};
