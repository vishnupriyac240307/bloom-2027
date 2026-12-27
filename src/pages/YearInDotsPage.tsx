import React, { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import { formatLongDate, getAllDatesInYear, MONTH_SHORT } from '../lib/dates';
import { MOOD_META, MoodId } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

export const YearInDotsPage: React.FC = () => {
  const { state, getDailyEntry, updateDailyEntry, pushToast } = usePlanner();
  const [inspectDate, setInspectDate] = useState<string | null>(null);

  const allDates2027 = useMemo(() => getAllDatesInYear(2027), []);

  const datesByMonth = useMemo(() => {
    const groups: string[][] = Array.from({ length: 12 }, () => []);
    allDates2027.forEach((dk) => {
      const m = Number(dk.slice(5, 7)) - 1;
      groups[m].push(dk);
    });
    return groups;
  }, [allDates2027]);

  const distribution = useMemo(() => {
    const counts: Record<MoodId, number> = {
      happy: 0,
      calm: 0,
      neutral: 0,
      sad: 0,
      stressed: 0,
    };
    allDates2027.forEach((dk) => {
      const mood = state.dailyEntries[dk]?.mood;
      if (mood) counts[mood]++;
    });
    return (Object.keys(MOOD_META) as MoodId[]).map((mId) => ({
      mood: MOOD_META[mId].label,
      count: counts[mId],
      color: MOOD_META[mId].dotColor,
      emoji: MOOD_META[mId].emoji,
    }));
  }, [allDates2027, state.dailyEntries]);

  const totalLogged = distribution.reduce((s, d) => s + d.count, 0);
  const inspectedEntry = inspectDate ? getDailyEntry(inspectDate) : null;

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              2027 Year in Dots
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              All 365 days of 2027. Click any circle to inspect or record that day&apos;s mood and journal entry.
            </p>
          </div>
          <div className="rounded-full bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink)]">
            <span className="font-num text-[var(--accent-strong)]">{totalLogged}</span> / 365 days recorded
          </div>
        </div>

        {/* Mood Legend */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(MOOD_META) as MoodId[]).map((mId) => {
            const m = MOOD_META[mId];
            return (
              <span
                key={mId}
                className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium text-[var(--ink)]"
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: m.dotColor }} />
                {m.label}
              </span>
            );
          })}
          <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/50 px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
            <span className="h-3 w-3 rounded-full border border-[var(--glass-border-inner)] bg-white/60" />
            Unrecorded
          </span>
        </div>
      </GlassCard>

      {/* 365 Dots Grid by Month */}
      <GlassCard className="overflow-x-auto p-5 sm:p-6">
        <div className="min-w-[680px]">
          <div className="grid grid-cols-12 gap-3">
            {datesByMonth.map((days, mIdx) => (
              <div key={MONTH_SHORT[mIdx]} className="flex flex-col items-center">
                <span className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                  {MONTH_SHORT[mIdx]}
                </span>
                <div className="flex flex-col gap-1.5">
                  {days.map((dk, dIdx) => {
                    const mood = state.dailyEntries[dk]?.mood;
                    const bg = mood ? MOOD_META[mood].dotColor : 'rgba(255,255,255,0.72)';
                    const hasJournal = Boolean(state.dailyEntries[dk]?.journal?.trim());
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => setInspectDate(dk)}
                        title={`${dk}${mood ? ` · ${MOOD_META[mood].label}` : ' · Unrecorded'}`}
                        className={`relative flex h-5 w-5 items-center justify-center rounded-full border transition hover:scale-125 ${
                          mood ? 'border-white/90 shadow-xs' : 'border-[var(--glass-border-inner)]/60 hover:border-[var(--accent)]'
                        }`}
                        style={{ backgroundColor: bg }}
                      >
                        {hasJournal && (
                          <span className="h-1 w-1 rounded-full bg-[var(--ink)]/55" />
                        )}
                        <span className="sr-only">
                          {MONTH_SHORT[mIdx]} {dIdx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Yearly Mood Distribution Chart */}
      <GlassCard className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
          Yearly Mood Distribution
        </h2>
        <p className="mb-4 text-xs text-[var(--ink-muted)]">
          {totalLogged === 0
            ? 'Start logging your daily mood to watch your emotional palette bloom.'
            : 'Exact count of moods recorded across 2027.'}
        </p>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distribution}>
              <XAxis dataKey="mood" tick={{ fill: '#6f6178', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 16,
                  border: '1px solid rgba(255,255,255,0.9)',
                  background: 'rgba(255,255,255,0.92)',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" name="Days" radius={[10, 10, 0, 0]}>
                {distribution.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Day Inspector Modal */}
      <Modal
        open={Boolean(inspectDate)}
        onClose={() => setInspectDate(null)}
        title={inspectDate ? formatLongDate(inspectDate) : ''}
        subtitle="Record or update your mood and journal reflection for this day."
      >
        {inspectDate && inspectedEntry && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--ink-soft)]">Mood</p>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(MOOD_META) as MoodId[]).map((mId) => {
                  const m = MOOD_META[mId];
                  const active = inspectedEntry.mood === mId;
                  return (
                    <button
                      key={mId}
                      type="button"
                      onClick={() => {
                        updateDailyEntry(inspectDate, { mood: mId });
                        pushToast(`Updated mood for ${inspectDate}`, 'info');
                      }}
                      className={`flex flex-col items-center gap-1 rounded-2xl border py-2.5 text-xs transition ${
                        active ? 'ring-2 ring-[var(--accent)] border-white' : 'border-white/70 bg-white/60 hover:bg-white'
                      }`}
                      style={active ? { backgroundColor: m.bg } : undefined}
                    >
                      <span className="text-lg">{m.emoji}</span>
                      <span className="text-[10px] font-semibold" style={{ color: active ? m.color : 'var(--ink-soft)' }}>
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              {inspectedEntry.mood && (
                <button
                  type="button"
                  onClick={() => updateDailyEntry(inspectDate, { mood: null })}
                  className="mt-2 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[#b44365]"
                >
                  Clear mood
                </button>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[var(--ink-soft)]">Journal Entry</p>
              <textarea
                value={inspectedEntry.journal}
                onChange={(e) => updateDailyEntry(inspectDate, { journal: e.target.value })}
                rows={4}
                placeholder="Write a reflection for this day..."
                className="bloom-input w-full rounded-2xl p-3.5 text-sm leading-relaxed"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspectDate(null)}
                className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
