import { PlannerState } from '../types/planner';
import { computeJournalStats, computeLongestHabitStreak } from './dates';

export const XP_VALUES = {
  TASK_COMPLETE: 20,
  HABIT_COMPLETE: 15,
  MOOD_LOG: 5,
  JOURNAL_ENTRY: 20,
  WATER_GOAL_8: 15,
  MILESTONE_COMPLETE: 30,
  FOCUS_SESSION: 15,
};

export const LEVEL_TITLES = [
  'Seedling',
  'Budding Dreamer',
  'Morning Light',
  'Steady Bloom',
  'Calm Strategist',
  'Rising Analyst',
  'Quiet Powerhouse',
  'Radiant Mind',
  'Mountain Climber',
  'Bloom Icon',
  'Peak Luminous',
  'Aurora Legend',
];

/**
 * Progressive XP curve:
 * Lv 1 starts at 0 XP, needs 100 to reach Lv 2
 * Lv 2 needs +150 (250 total) to reach Lv 3
 * Lv 3 needs +200 (450 total) to reach Lv 4
 * Each level increases its gap by +50 XP.
 */
export function getXpForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += 100 + (l - 1) * 50;
  }
  return total;
}

export function computeLevelInfo(totalXp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelAt: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPct: number;
} {
  let level = 1;
  while (totalXp >= getXpForLevel(level + 1) && level < 99) {
    level++;
  }
  const currentLevelXp = getXpForLevel(level);
  const nextLevelAt = getXpForLevel(level + 1);
  const xpIntoLevel = Math.max(0, totalXp - currentLevelXp);
  const xpNeededForNext = Math.max(1, nextLevelAt - currentLevelXp);
  const progressPct = Math.min(100, Math.round((xpIntoLevel / xpNeededForNext) * 100));
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    currentLevelXp,
    nextLevelAt,
    xpIntoLevel,
    xpNeededForNext,
    progressPct,
  };
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: 'sprout' | 'flame' | 'star' | 'trophy' | 'book' | 'check' | 'target' | 'sparkles';
  accent: string;
  bg: string;
  target: number;
  evaluate: (state: PlannerState) => { current: number; target: number; unlocked: boolean };
}

function getBestLongestStreak(state: PlannerState): number {
  if (!state.habits.length) return 0;
  return state.habits.reduce(
    (max, h) => Math.max(max, computeLongestHabitStreak(h.id, state.dailyEntries)),
    0
  );
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_bloom',
    title: 'First Bloom',
    description: 'Complete your very first task or daily habit.',
    icon: 'sprout',
    accent: '#4aa586',
    bg: '#e1f6ee',
    target: 1,
    evaluate: (state) => {
      const doneTasks = state.tasks.filter((t) => t.completed).length;
      const doneHabits = Object.values(state.dailyEntries).reduce(
        (s, e) => s + (e.completedHabitIds?.length || 0),
        0
      );
      const current = doneTasks + doneHabits;
      return { current: Math.min(current, 1), target: 1, unlocked: current >= 1 };
    },
  },
  {
    id: 'streak_3',
    title: '3-Day Spark',
    description: 'Keep any daily habit going for 3 consecutive days.',
    icon: 'flame',
    accent: '#d97c9f',
    bg: '#fde6ef',
    target: 3,
    evaluate: (state) => {
      const current = getBestLongestStreak(state);
      return { current: Math.min(current, 3), target: 3, unlocked: current >= 3 };
    },
  },
  {
    id: 'streak_7',
    title: 'Week of Bloom',
    description: 'Reach a 7-day consecutive habit streak.',
    icon: 'sparkles',
    accent: '#8f74cf',
    bg: '#efe7fc',
    target: 7,
    evaluate: (state) => {
      const current = getBestLongestStreak(state);
      return { current: Math.min(current, 7), target: 7, unlocked: current >= 7 };
    },
  },
  {
    id: 'streak_14',
    title: 'Fortnight Glow',
    description: 'Sustain a genuine 14-day consecutive habit streak.',
    icon: 'star',
    accent: '#4f8dc9',
    bg: '#e3f1fd',
    target: 14,
    evaluate: (state) => {
      const current = getBestLongestStreak(state);
      return { current: Math.min(current, 14), target: 14, unlocked: current >= 14 };
    },
  },
  {
    id: 'streak_30',
    title: 'Moonlight Rhythm',
    description: 'Master consistency with a 30-day habit streak.',
    icon: 'trophy',
    accent: '#c28b2c',
    bg: '#fff4cf',
    target: 30,
    evaluate: (state) => {
      const current = getBestLongestStreak(state);
      return { current: Math.min(current, 30), target: 30, unlocked: current >= 30 };
    },
  },
  {
    id: 'tasks_100',
    title: 'Century Maker',
    description: 'Complete 100 real tasks inside Bloom 2027.',
    icon: 'check',
    accent: '#d97f5c',
    bg: '#ffece2',
    target: 100,
    evaluate: (state) => {
      const current = state.tasks.filter((t) => t.completed).length;
      return { current: Math.min(current, 100), target: 100, unlocked: current >= 100 };
    },
  },
  {
    id: 'journal_30',
    title: 'Quiet Chronicler',
    description: 'Write meaningful journal entries (10+ chars) on 30 days.',
    icon: 'book',
    accent: '#7a63b8',
    bg: '#eee6fc',
    target: 30,
    evaluate: (state) => {
      const { totalDays } = computeJournalStats(state.dailyEntries);
      return { current: Math.min(totalDays, 30), target: 30, unlocked: totalDays >= 30 };
    },
  },
  {
    id: 'goal_milestone',
    title: 'Peak Stepper',
    description: 'Check off your first milestone on any 2027 goal.',
    icon: 'target',
    accent: '#3d997d',
    bg: '#dff5ed',
    target: 1,
    evaluate: (state) => {
      const count = state.goals.reduce(
        (sum, g) => sum + g.milestones.filter((m) => m.completed).length,
        0
      );
      return { current: Math.min(count, 1), target: 1, unlocked: count >= 1 };
    },
  },
];

/**
 * Compute authoritative XP strictly from the deduplicated xpLedger.
 * Also supports migrating legacy v1 state without duplicating events.
 */
export function buildXpLedgerFromState(state: PlannerState): Record<string, { key: string; amount: number; label: string; timestamp: string }> {
  const next: Record<string, { key: string; amount: number; label: string; timestamp: string }> = {
    ...(state.xpLedger ?? {}),
  };

  // Ensure every completed task has a single deterministic entry
  for (const t of state.tasks) {
    if (t.completed) {
      const key = `task:${t.id}`;
      if (!next[key]) {
        next[key] = {
          key,
          amount: XP_VALUES.TASK_COMPLETE,
          label: `Completed task: ${t.title}`,
          timestamp: t.createdAt || state.updatedAt,
        };
      }
    }
  }

  // Ensure every genuinely completed habit/mood/journal/water goal has a single key
  for (const [date, entry] of Object.entries(state.dailyEntries)) {
    for (const hId of entry.completedHabitIds || []) {
      const key = `habit:${date}:${hId}`;
      if (!next[key]) {
        const habit = state.habits.find((h) => h.id === hId);
        next[key] = {
          key,
          amount: XP_VALUES.HABIT_COMPLETE,
          label: `Habit done: ${habit?.title || 'Daily ritual'} (${date})`,
          timestamp: `${date}T12:00:00.000Z`,
        };
      }
    }
    if (entry.mood) {
      const key = `mood:${date}`;
      if (!next[key]) {
        next[key] = {
          key,
          amount: XP_VALUES.MOOD_LOG,
          label: `Mood check-in (${date})`,
          timestamp: `${date}T12:00:00.000Z`,
        };
      }
    }
    if ((entry.journal || '').trim().length >= 10) {
      const key = `journal:${date}`;
      if (!next[key]) {
        next[key] = {
          key,
          amount: XP_VALUES.JOURNAL_ENTRY,
          label: `Journal reflection (${date})`,
          timestamp: `${date}T12:00:00.000Z`,
        };
      }
    }
    if ((entry.waterGlasses || 0) >= 8) {
      const key = `water8:${date}`;
      if (!next[key]) {
        next[key] = {
          key,
          amount: XP_VALUES.WATER_GOAL_8,
          label: `Hydration goal met (${date})`,
          timestamp: `${date}T12:00:00.000Z`,
        };
      }
    }
  }

  for (const g of state.goals) {
    for (const m of g.milestones) {
      if (m.completed) {
        const key = `milestone:${g.id}:${m.id}`;
        if (!next[key]) {
          next[key] = {
            key,
            amount: XP_VALUES.MILESTONE_COMPLETE,
            label: `Milestone: ${m.title}`,
            timestamp: g.createdAt || state.updatedAt,
          };
        }
      }
    }
  }

  return next;
}

export function sumXpLedger(xpLedger: Record<string, { amount: number }> | undefined, bonus = 0): number {
  const fromLedger = Object.values(xpLedger ?? {}).reduce((s, e) => s + (e?.amount || 0), 0);
  return fromLedger + (bonus || 0);
}
