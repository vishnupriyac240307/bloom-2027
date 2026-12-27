import React, { useMemo, useState } from 'react';
import { BarChart3, Sparkles, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import {
  computeMonthlyHabitRate,
  formatDayMonth,
  formatINR,
  getAllDatesInYear,
  getLastNDates,
  getMonthKey,
  getTodayKey,
  MONTH_NAMES,
  MONTH_SHORT,
} from '../lib/dates';
import { MOOD_META, MoodId } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressRing } from '../components/ui/ProgressRing';

type RangeKey = '7d' | '30d' | 'month' | 'year';

export const AnalyticsPage: React.FC = () => {
  const { state } = usePlanner();
  const todayKey = getTodayKey();
  const [range, setRange] = useState<RangeKey>('7d');
  const [selectedMonth, setSelectedMonth] = useState<number>(1); // 1..12

  const dateWindow = useMemo(() => {
    if (range === '7d') return getLastNDates(todayKey, 7);
    if (range === '30d') return getLastNDates(todayKey, 30);
    if (range === 'month') {
      const prefix = getMonthKey(2027, selectedMonth);
      return getAllDatesInYear(2027).filter((dk) => dk.startsWith(prefix));
    }
    return getAllDatesInYear(2027);
  }, [range, selectedMonth, todayKey]);

  // Daily task completion + productivity series
  const dailySeries = useMemo(() => {
    const slice = range === 'year' ? dateWindow.slice(0, 60) : dateWindow;
    return slice.map((dk) => {
      const dayTasks = state.tasks.filter((t) => t.date === dk);
      const completed = dayTasks.filter((t) => t.completed).length;
      const entry = state.dailyEntries[dk];
      return {
        label: formatDayMonth(dk),
        date: dk,
        tasksDone: completed,
        tasksTotal: dayTasks.length,
        habitsDone: entry?.completedHabitIds?.length || 0,
        focusMins: entry?.focusMinutes || 0,
        sleep: entry?.sleepHours || 0,
        water: entry?.waterGlasses || 0,
        steps: entry?.steps || 0,
      };
    });
  }, [dateWindow, range, state.dailyEntries, state.tasks]);

  // Weekly productivity (grouped into 7-day rolling blocks for last 4 weeks)
  const weeklyProductivity = useMemo(() => {
    const all28 = getLastNDates(todayKey, 28);
    const weeks = [];
    for (let w = 0; w < 4; w++) {
      const chunk = all28.slice(w * 7, w * 7 + 7);
      const tasksDone = state.tasks.filter((t) => t.completed && chunk.includes(t.date)).length;
      const habitsDone = chunk.reduce(
        (s, dk) => s + (state.dailyEntries[dk]?.completedHabitIds?.length || 0),
        0
      );
      const focusMins = chunk.reduce(
        (s, dk) => s + (state.dailyEntries[dk]?.focusMinutes || 0),
        0
      );
      weeks.push({
        week: `Wk ${w + 1} (${formatDayMonth(chunk[0])})`,
        tasksDone,
        habitsDone,
        focusHrs: Number((focusMins / 60).toFixed(1)),
      });
    }
    return weeks;
  }, [state.dailyEntries, state.tasks, todayKey]);

  // Monthly habit consistency per habit
  const habitConsistencyData = useMemo(() => {
    return state.habits.map((h) => {
      const res = computeMonthlyHabitRate(h.id, state.dailyEntries, 2027, selectedMonth);
      return {
        name: h.title.length > 22 ? `${h.title.slice(0, 22)}…` : h.title,
        fullTitle: h.title,
        pct: res.pct,
        completed: res.completed,
        total: res.total,
        color: h.color,
      };
    });
  }, [selectedMonth, state.dailyEntries, state.habits]);

  // Goal completion summary
  const overallGoalPct = useMemo(() => {
    if (!state.goals.length) return 0;
    return Math.round(state.goals.reduce((s, g) => s + g.progress, 0) / state.goals.length);
  }, [state.goals]);

  // Monthly Financial Cashflow (2027)
  const financeMonthly = useMemo(() => {
    return MONTH_SHORT.map((label, idx) => {
      const mk = getMonthKey(2027, idx + 1);
      const txs = state.transactions.filter((t) => t.date.startsWith(mk));
      return {
        month: label,
        income: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
        savings: txs.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0),
      };
    });
  }, [state.transactions]);

  // Yearly Mood Distribution (2027)
  const moodDist = useMemo(() => {
    const counts: Record<MoodId, number> = { happy: 0, calm: 0, neutral: 0, sad: 0, stressed: 0 };
    Object.values(state.dailyEntries).forEach((e) => {
      if (e.mood) counts[e.mood]++;
    });
    return (Object.keys(MOOD_META) as MoodId[]).map((mId) => ({
      mood: MOOD_META[mId].label,
      count: counts[mId],
      color: MOOD_META[mId].dotColor,
    }));
  }, [state.dailyEntries]);

  const hasAnyTasks = dailySeries.some((d) => d.tasksTotal > 0 || d.tasksDone > 0);
  const hasAnyWeekly = weeklyProductivity.some((w) => w.tasksDone > 0 || w.habitsDone > 0 || w.focusHrs > 0);
  const hasAnyHealth = dailySeries.some((d) => d.sleep > 0 || d.water > 0 || d.steps > 0);
  const hasAnyFinance = state.transactions.length > 0;
  const hasAnyMood = moodDist.some((m) => m.count > 0);

  const tooltipStyle = {
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.9)',
    background: 'rgba(255,255,255,0.94)',
    fontSize: 12,
    boxShadow: '0 10px 26px -10px rgba(95,68,118,0.2)',
  };

  return (
    <div className="space-y-5">
      {/* Header + Date Filters */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[var(--accent)]" />
              <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
                Progress &amp; Insights
              </h1>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Every chart below renders strictly from your real saved records — zero fabricated progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-white/65 p-1">
              {(
                [
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'month', label: 'Month' },
                  { id: 'year', label: '2027' },
                ] as { id: RangeKey; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`press-feedback rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    range === opt.id
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              aria-label="Select month for consistency"
              className="bloom-input rounded-full px-3.5 py-2 text-xs font-semibold"
            >
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m} 2027
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Row 1: Daily Task Completion + Weekly Productivity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Daily Task Completion
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Completed vs scheduled tasks across your selected window
          </p>
          {!hasAnyTasks ? (
            <EmptyChart message="Add and complete tasks on Today to watch your daily chart bloom." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.18)" />
                  <XAxis dataKey="label" tick={{ fill: '#6f6178', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="tasksTotal" name="Total Tasks" fill="#e6daf2" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="tasksDone" name="Completed" fill="#d97c9f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Weekly Productivity (Last 4 Weeks)
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Tasks finished, habits checked, and focus hours logged
          </p>
          {!hasAnyWeekly ? (
            <EmptyChart message="Complete habits, tasks, or focus sessions to populate weekly momentum." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={weeklyProductivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.18)" />
                  <XAxis dataKey="week" tick={{ fill: '#6f6178', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="tasksDone" name="Tasks Done" fill="#9ec5f2" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="habitsDone" name="Habits Done" fill="#8ad8bd" radius={[6, 6, 0, 0]} />
                  <Line type="monotone" dataKey="focusHrs" name="Focus (hrs)" stroke="#b388d9" strokeWidth={2.5} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Row 2: Monthly Habit Consistency + Goal Completion Dashboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Monthly Habit Consistency ({MONTH_NAMES[selectedMonth - 1]} 2027)
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Exact completion percentage for each habit in {MONTH_NAMES[selectedMonth - 1]}
          </p>
          {state.habits.length === 0 ? (
            <EmptyChart message="Create daily habits to measure monthly consistency." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={habitConsistencyData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.16)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={135} tick={{ fill: '#55475f', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number, _n, props) => [
                      `${v}% (${props?.payload?.completed ?? 0}/${props?.payload?.total ?? 0} days)`,
                      'Consistency',
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Bar dataKey="pct" radius={[0, 10, 10, 0]} barSize={20}>
                    {habitConsistencyData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard className="flex flex-col p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Goal Completion
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {state.goals.length} active 2027 goals
              </p>
            </div>
            <ProgressRing value={overallGoalPct} size={76} strokeWidth={7} sublabel="avg" />
          </div>

          <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {state.goals.map((g) => (
              <div key={g.id} className="rounded-2xl bg-white/55 px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-[var(--ink)]">{g.title}</span>
                  <span className="font-num shrink-0 font-bold text-[var(--ink)]">{g.progress}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${g.progress}%`, backgroundColor: g.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Row 3: Financial Trends + Health Trends */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <div className="mb-1 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#3c9a7d]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Income, Expenses &amp; Savings (INR)
            </h2>
          </div>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">2027 actual recorded transactions</p>
          {!hasAnyFinance ? (
            <EmptyChart message="Record income, expenses, or savings in Finances to see your cashflow trend." />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeMonthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.18)" />
                  <XAxis dataKey="month" tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={tooltipStyle} />
                  <Bar dataKey="income" name="Income" fill="#8ad8bd" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#f2a4bc" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="savings" name="Savings" fill="#c3adeb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Health &amp; Wellness Trends
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Hydration (glasses) &amp; sleep (hours) over your selected period
          </p>
          {!hasAnyHealth ? (
            <EmptyChart message="Log water, sleep, or steps on Today / Health to track wellness trends." />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <defs>
                    <linearGradient id="anaWater" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#89c4eb" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="#89c4eb" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="anaSleep" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c2aae8" stopOpacity={0.55} />
                      <stop offset="95%" stopColor="#c2aae8" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.18)" />
                  <XAxis dataKey="label" tick={{ fill: '#6f6178', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="water" name="Water (glasses)" stroke="#5aa4d6" strokeWidth={2} fill="url(#anaWater)" />
                  <Area type="monotone" dataKey="sleep" name="Sleep (hrs)" stroke="#9b7ed1" strokeWidth={2} fill="url(#anaSleep)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Row 4: Yearly Mood Distribution */}
      <GlassCard className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
          Yearly Mood Distribution
        </h2>
        <p className="mb-4 text-xs text-[var(--ink-muted)]">
          All moods genuinely logged across 2027
        </p>
        {!hasAnyMood ? (
          <EmptyChart message="Pick a mood on Today or Year in Dots to visualize your emotional balance." />
        ) : (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moodDist}>
                <XAxis dataKey="mood" tick={{ fill: '#6f6178', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Days" radius={[10, 10, 0, 0]}>
                  {moodDist.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

const EmptyChart: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex h-[210px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 px-6 text-center">
    <Sparkles className="mb-2 h-6 w-6 text-[var(--accent)] opacity-70" />
    <p className="max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">{message}</p>
  </div>
);
