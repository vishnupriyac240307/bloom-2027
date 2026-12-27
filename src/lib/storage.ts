import { PlannerState } from '../types/planner';
import { createInitialState } from './seed';
import { buildXpLedgerFromState, computeLevelInfo, sumXpLedger } from './gamification';
import { supabase } from './supabase';

const STORAGE_KEY = 'bloom_2027_planner_v1';

/**
 * Lossless migration from schemaVersion 1 -> 2.
 * Preserves every existing task, habit, journal, mood, goal, transaction,
 * vision item, event, timetable slot, content post, monthly reset, and setting.
 */
export function migrateAndNormalizeState(parsed: Partial<PlannerState>): PlannerState {
  const base = createInitialState();
  const merged: PlannerState = {
    ...base,
    ...parsed,
    schemaVersion: 2,
    profile: { ...base.profile, ...(parsed.profile ?? {}) },
    notifications: { ...base.notifications, ...(parsed.notifications ?? {}) },
    budget: { ...base.budget, ...(parsed.budget ?? {}) },
    dailyEntries: { ...base.dailyEntries, ...(parsed.dailyEntries ?? {}) },
    monthlyResets: { ...base.monthlyResets, ...(parsed.monthlyResets ?? {}) },
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : base.tasks,
    habits: Array.isArray(parsed.habits) ? parsed.habits : base.habits,
    timetable: Array.isArray(parsed.timetable) ? parsed.timetable : base.timetable,
    events: Array.isArray(parsed.events) ? parsed.events : base.events,
    goals: Array.isArray(parsed.goals) ? parsed.goals : base.goals,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
    contentPosts: Array.isArray(parsed.contentPosts) ? parsed.contentPosts : base.contentPosts,
    visionItems: Array.isArray(parsed.visionItems) ? parsed.visionItems : base.visionItems,
    xpLedger: parsed.xpLedger && typeof parsed.xpLedger === 'object' ? parsed.xpLedger : {},
    unlockedAchievements:
      parsed.unlockedAchievements && typeof parsed.unlockedAchievements === 'object'
        ? parsed.unlockedAchievements
        : {},
    lastCelebratedLevel:
      typeof parsed.lastCelebratedLevel === 'number' && parsed.lastCelebratedLevel >= 1
        ? parsed.lastCelebratedLevel
        : 1,
  };

  // Deduplicate tasks by id just in case of corrupted imports
  const seenTasks = new Set<string>();
  merged.tasks = merged.tasks.filter((t) => {
    if (!t?.id || seenTasks.has(t.id)) return false;
    seenTasks.add(t.id);
    return true;
  });

  // Backfill/verify deterministic XP ledger without duplicating any completion event
  merged.xpLedger = buildXpLedgerFromState(merged);
  const xp = sumXpLedger(merged.xpLedger, merged.pointsBonus);
  const currentLevel = computeLevelInfo(xp).level;
  if (!parsed.lastCelebratedLevel) {
    merged.lastCelebratedLevel = currentLevel;
  }

  return merged;
}

export function loadLocalState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return migrateAndNormalizeState(parsed);
  } catch {
    return createInitialState();
  }
}

export function saveLocalState(state: PlannerState): { ok: boolean; error?: string; bytes?: number } {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, bytes: serialized.length };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Storage quota exceeded. Export a backup and remove large images.';
    return { ok: false, error: msg };
  }
}

export function clearLocalState(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getLocalStorageBytes(): number {
  try {
    return (localStorage.getItem(STORAGE_KEY) || '').length;
  } catch {
    return 0;
  }
}

export async function loadRemoteState(userId: string): Promise<{ data: PlannerState | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Supabase not configured.' };
  const { data, error } = await supabase
    .from('planner_states')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (!data?.data) return { data: null, error: null };

  return {
    data: migrateAndNormalizeState(data.data as Partial<PlannerState>),
    error: null,
  };
}

export async function saveRemoteState(userId: string, state: PlannerState): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' };
  const { error } = await supabase.from('planner_states').upsert(
    {
      user_id: userId,
      data: state,
      schema_version: state.schemaVersion,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  return { error: error?.message ?? null };
}
