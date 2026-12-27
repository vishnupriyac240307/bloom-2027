import React, { useMemo } from 'react';
import {
  Activity,
  Droplets,
  Footprints,
  HeartPulse,
  Minus,
  Moon,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import { formatDayMonth, getLastNDates, getTodayKey, MONTH_NAMES } from '../lib/dates';
import { MOOD_META, MoodId } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';

export const HealthPage: React.FC = () => {
  const { state, selectedDate, setSelectedDate, getDailyEntry, updateDailyEntry, pushToast } =
    usePlanner();

  const activeDate = selectedDate || getTodayKey();
  const entry = getDailyEntry(activeDate);

  const weeklyData = useMemo(() => {
    const days = getLastNDates(activeDate, 7);
    return days.map((dk) => {
      const e = state.dailyEntries[dk];
      return {
        date: formatDayMonth(dk),
        water: e?.waterGlasses ?? 0,
        sleep: e?.sleepHours ?? 0,
        exercise: e?.exerciseMinutes ?? 0,
        steps: e?.steps ?? 0,
      };
    });
  }, [activeDate, state.dailyEntries]);

  const monthSummary = useMemo(() => {
    const prefix = activeDate.slice(0, 7);
    const entries = Object.values(state.dailyEntries).filter((e) => e.date.startsWith(prefix));
    const loggedDays = entries.filter(
      (e) => e.waterGlasses > 0 || e.sleepHours > 0 || e.exerciseMinutes > 0 || e.steps > 0 || e.mood
    );
    const avgWater = loggedDays.length
      ? (entries.reduce((s, e) => s + e.waterGlasses, 0) / loggedDays.length).toFixed(1)
      : '0';
    const avgSleep = loggedDays.length
      ? (entries.reduce((s, e) => s + e.sleepHours, 0) / loggedDays.length).toFixed(1)
      : '0';
    const totalExercise = entries.reduce((s, e) => s + (e.exerciseMinutes || 0), 0);
    const totalSteps = entries.reduce((s, e) => s + (e.steps || 0), 0);
    return { loggedCount: loggedDays.length, avgWater, avgSleep, totalExercise, totalSteps };
  }, [activeDate, state.dailyEntries]);

  const moodHistory = useMemo(() => {
    return Object.values(state.dailyEntries)
      .filter((e) => e.mood !== null)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12);
  }, [state.dailyEntries]);

  const activeMonthNum = Number(activeDate.slice(5, 7));
  const activeMonthName = MONTH_NAMES[(activeMonthNum - 1) % 12] || '';

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              Health &amp; Soft Wellness
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Track hydration, sleep, movement, steps, mood history &amp; gentle notes.
            </p>
          </div>
          <input
            type="date"
            value={activeDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Choose wellness date"
            className="bloom-input rounded-full px-4 py-2 text-xs font-semibold"
          />
        </div>
      </GlassCard>

      {/* Editable Metric Trackers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Water */}
        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#dff0fc] text-[#3a7cb0]">
              <Droplets className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Water
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="font-num text-3xl font-bold text-[var(--ink)]">{entry.waterGlasses}</p>
              <p className="text-xs text-[var(--ink-muted)]">of 8 glasses</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateDailyEntry(activeDate, { waterGlasses: Math.max(0, entry.waterGlasses - 1) })}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[var(--ink)] shadow-xs hover:bg-white"
                aria-label="Decrease water"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateDailyEntry(activeDate, { waterGlasses: Math.min(20, entry.waterGlasses + 1) })}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#87c3ec] text-white shadow-xs hover:brightness-105"
                aria-label="Increase water"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </GlassCard>

        {/* Sleep */}
        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eee6fc] text-[#6d52a8]">
              <Moon className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Sleep
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <input
                type="number"
                step={0.5}
                min={0}
                max={24}
                value={entry.sleepHours}
                onChange={(e) =>
                  updateDailyEntry(activeDate, {
                    sleepHours: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                  })
                }
                aria-label="Sleep hours"
                className="bloom-input w-24 rounded-xl px-3 py-1.5 font-num text-2xl font-bold"
              />
              <span className="text-xs font-medium text-[var(--ink-muted)]">hrs</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">Aim for 7–8 gentle hours</p>
          </div>
        </GlassCard>

        {/* Exercise & Movement */}
        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e0f6ee] text-[#2e7a63]">
              <Activity className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Movement
            </span>
          </div>
          <div className="mt-4 space-y-2">
            <div className="flex items-baseline gap-1">
              <input
                type="number"
                min={0}
                max={600}
                value={entry.exerciseMinutes}
                onChange={(e) =>
                  updateDailyEntry(activeDate, {
                    exerciseMinutes: Math.max(0, Math.min(600, Number(e.target.value) || 0)),
                  })
                }
                aria-label="Exercise minutes"
                className="bloom-input w-24 rounded-xl px-3 py-1.5 font-num text-2xl font-bold"
              />
              <span className="text-xs font-medium text-[var(--ink-muted)]">mins</span>
            </div>
            <input
              type="text"
              value={entry.exerciseType}
              onChange={(e) => updateDailyEntry(activeDate, { exerciseType: e.target.value })}
              placeholder="Walk, yoga, stretch..."
              className="bloom-input w-full rounded-xl px-2.5 py-1 text-xs"
            />
          </div>
        </GlassCard>

        {/* Daily Steps */}
        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ffeedf] text-[#b46d3d]">
              <Footprints className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Steps
            </span>
          </div>
          <div className="mt-4">
            <input
              type="number"
              min={0}
              step={100}
              value={entry.steps}
              onChange={(e) =>
                updateDailyEntry(activeDate, { steps: Math.max(0, Number(e.target.value) || 0) })
              }
              aria-label="Daily steps"
              className="bloom-input w-full rounded-xl px-3 py-1.5 font-num text-2xl font-bold"
            />
            <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
              {Math.min(100, Math.round((entry.steps / 8000) * 100))}% of 8,000 steps goal
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Weekly Hydration &amp; Sleep
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">Last 7 days ending {formatDayMonth(activeDate)}</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.2)" />
                <XAxis dataKey="date" tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.92)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="water" name="Water (glasses)" fill="#89c4eb" radius={[8, 8, 0, 0]} />
                <Bar dataKey="sleep" name="Sleep (hrs)" fill="#c2aae8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Weekly Movement &amp; Steps
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">Live logs from your saved entries</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="stepsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#85d4b7" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#85d4b7" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.2)" />
                <XAxis dataKey="date" tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.92)',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="steps"
                  name="Steps"
                  stroke="#5fb698"
                  strokeWidth={2.5}
                  fill="url(#stepsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Bottom Row: Wellness Journal + Mood History + Monthly Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">Wellness Journal</h2>
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(Object.keys(MOOD_META) as MoodId[]).map((mId) => {
              const m = MOOD_META[mId];
              const active = entry.mood === mId;
              return (
                <button
                  key={mId}
                  type="button"
                  onClick={() => {
                    updateDailyEntry(activeDate, { mood: mId });
                    pushToast(`Mood recorded: ${m.label}`, 'info');
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active ? 'ring-2 ring-[var(--accent)]' : 'bg-white/60 hover:bg-white'
                  }`}
                  style={active ? { backgroundColor: m.bg, color: m.color } : undefined}
                >
                  {m.emoji} {m.label}
                </button>
              );
            })}
          </div>
          <textarea
            value={entry.wellnessNote}
            onChange={(e) => updateDailyEntry(activeDate, { wellnessNote: e.target.value })}
            rows={4}
            placeholder="How did your body & energy feel today? Notice sleep quality, screen fatigue, cravings, or gratitude..."
            className="bloom-input w-full rounded-2xl p-3.5 text-sm leading-relaxed"
          />
        </GlassCard>

        <GlassCard className="p-5 sm:p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">Mood History</h2>
          {moodHistory.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 p-6 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-[var(--accent)] opacity-60" />
              <p className="text-xs text-[var(--ink-muted)]">
                Log your first mood above or on Today to see your emotional timeline.
              </p>
            </div>
          ) : (
            <ul className="mt-3 max-h-[220px] space-y-2 overflow-y-auto pr-1">
              {moodHistory.map((item) => {
                const m = MOOD_META[item.mood!];
                return (
                  <li
                    key={item.date}
                    className="flex items-center justify-between rounded-xl bg-white/65 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[var(--ink)]">{formatDayMonth(item.date)}</span>
                    <span
                      className="rounded-full px-2.5 py-0.5 font-semibold"
                      style={{ backgroundColor: m.bg, color: m.color }}
                    >
                      {m.emoji} {m.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6 lg:col-span-3">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            {activeMonthName} Summary
          </h2>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Based on {monthSummary.loggedCount} logged {monthSummary.loggedCount === 1 ? 'day' : 'days'}
          </p>
          <div className="mt-4 space-y-2.5">
            {[
              { label: 'Avg Water', value: `${monthSummary.avgWater} glasses` },
              { label: 'Avg Sleep', value: `${monthSummary.avgSleep} hrs` },
              { label: 'Total Movement', value: `${monthSummary.totalExercise} mins` },
              { label: 'Total Steps', value: monthSummary.totalSteps.toLocaleString('en-IN') },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2.5">
                <span className="text-xs text-[var(--ink-soft)]">{row.label}</span>
                <span className="font-num text-xs font-bold text-[var(--ink)]">{row.value}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
