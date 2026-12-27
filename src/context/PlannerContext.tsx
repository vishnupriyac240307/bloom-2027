import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  BudgetSettings,
  CalendarEvent,
  ContentPost,
  DailyEntry,
  Goal,
  Habit,
  MonthlyReset,
  NotificationSettings,
  PageId,
  PlannerState,
  Profile,
  ThemeId,
  TimetableSlot,
  TodoTask,
  Transaction,
  VisionItem,
  XpEvent,
} from '../types/planner';
import { createEmptyDailyEntry, createEmptyMonthlyReset, createInitialState } from '../lib/seed';
import {
  clearLocalState,
  loadLocalState,
  loadRemoteState,
  migrateAndNormalizeState,
  saveLocalState,
  saveRemoteState,
} from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getMonthKey, getTodayKey, makeId } from '../lib/dates';
import {
  ACHIEVEMENTS,
  computeLevelInfo,
  sumXpLedger,
  XP_VALUES,
} from '../lib/gamification';
import { firePastelConfetti } from '../lib/confetti';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export type SyncStatus = 'local-only' | 'syncing' | 'synced' | 'error';
export type SaveState = 'saving' | 'saved' | 'error';

interface PlannerContextValue {
  state: PlannerState;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  syncStatus: SyncStatus;
  syncError: string | null;
  saveState: SaveState;
  saveError: string | null;
  lastSavedAt: string | null;
  verifyAndSaveNow: () => { ok: boolean; bytes?: number; error?: string };
  supabaseConfigured: boolean;
  user: User | null;
  authLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  forceCloudSync: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  levelUpBanner: { level: number; title: string } | null;
  dismissLevelUpBanner: () => void;
  getDailyEntry: (date?: string) => DailyEntry;
  updateDailyEntry: (date: string, patch: Partial<DailyEntry>) => void;
  logFocusSession: (date: string, minutes: number) => void;
  toggleHabit: (date: string, habitId: string) => void;
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  addTask: (task: Omit<TodoTask, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, patch: Partial<TodoTask>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  updateTimetableSlot: (id: string, patch: Partial<TimetableSlot>) => void;
  deleteTimetableSlot: (id: string) => void;
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  updateBudget: (patch: Partial<BudgetSettings>) => void;
  addContentPost: (post: Omit<ContentPost, 'id' | 'createdAt'>) => void;
  updateContentPost: (id: string, patch: Partial<ContentPost>) => void;
  deleteContentPost: (id: string) => void;
  addVisionItem: (item: Omit<VisionItem, 'id' | 'createdAt'>) => void;
  updateVisionItem: (id: string, patch: Partial<VisionItem>) => void;
  deleteVisionItem: (id: string) => void;
  updateMonthlyReset: (month: number, patch: Partial<MonthlyReset>) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  setTheme: (theme: ThemeId) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string; summary?: string };
  resetPlanner: () => void;
  totalPoints: number;
  levelInfo: ReturnType<typeof computeLevelInfo>;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function setXpEntry(
  ledger: Record<string, XpEvent>,
  key: string,
  amount: number,
  label: string
): Record<string, XpEvent> {
  if (ledger[key]) return ledger; // STRICT idempotency: never duplicate an award
  return {
    ...ledger,
    [key]: { key, amount, label, timestamp: new Date().toISOString() },
  };
}

function removeXpEntry(
  ledger: Record<string, XpEvent>,
  key: string
): Record<string, XpEvent> {
  if (!ledger[key]) return ledger;
  const next = { ...ledger };
  delete next[key];
  return next;
}

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlannerState>(() => loadLocalState());
  const [activePage, setActivePage] = useState<PageId>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local-only');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() => new Date().toISOString());
  const [levelUpBanner, setLevelUpBanner] = useState<{ level: number; title: string } | null>(null);

  const cloudSyncTimer = useRef<number | null>(null);
  const isFirstRender = useRef(true);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissLevelUpBanner = useCallback(() => {
    setLevelUpBanner(null);
  }, []);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Immediate reliable local persistence with explicit saving/saved/error state
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const res = saveLocalState(state);
      if (res.ok) {
        setSaveState('saved');
        setSaveError(null);
        setLastSavedAt(new Date().toISOString());
      } else {
        setSaveState('error');
        setSaveError(res.error || 'Could not save locally.');
      }
      return;
    }

    setSaveState('saving');
    const res = saveLocalState(state);
    if (res.ok) {
      setSaveState('saved');
      setSaveError(null);
      setLastSavedAt(new Date().toISOString());
    } else {
      setSaveState('error');
      setSaveError(res.error || 'Could not save locally.');
      pushToast(res.error || 'Local save failed — export a backup.', 'error');
    }
  }, [state, pushToast]);

  const verifyAndSaveNow = useCallback(() => {
    setSaveState('saving');
    const res = saveLocalState(state);
    if (res.ok) {
      setSaveState('saved');
      setSaveError(null);
      setLastSavedAt(new Date().toISOString());
      return { ok: true, bytes: res.bytes };
    }
    setSaveState('error');
    setSaveError(res.error || 'Could not save locally.');
    return { ok: false, error: res.error };
  }, [state]);

  // Supabase auth session listener
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load remote state on sign-in
  useEffect(() => {
    if (!user || !supabase) {
      setSyncStatus('local-only');
      return;
    }
    let cancelled = false;
    setSyncStatus('syncing');
    setSyncError(null);

    loadRemoteState(user.id).then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setSyncStatus('error');
        setSyncError(error);
        pushToast(`Cloud load failed: ${error}`, 'error');
        return;
      }
      if (data) {
        setState(data);
        setSyncStatus('synced');
        pushToast('Synced your planner from Supabase.', 'info');
      } else {
        saveRemoteState(user.id, state).then(({ error: saveErr }) => {
          if (cancelled) return;
          if (saveErr) {
            setSyncStatus('error');
            setSyncError(saveErr);
          } else {
            setSyncStatus('synced');
            pushToast('Initialized cloud backup on Supabase.', 'success');
          }
        });
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Debounced push to Supabase when signed in
  useEffect(() => {
    if (!user || !supabase) return;
    if (cloudSyncTimer.current) window.clearTimeout(cloudSyncTimer.current);
    setSyncStatus('syncing');
    cloudSyncTimer.current = window.setTimeout(async () => {
      const { error } = await saveRemoteState(user.id, state);
      if (error) {
        setSyncStatus('error');
        setSyncError(error);
      } else {
        setSyncStatus('synced');
        setSyncError(null);
      }
    }, 900);

    return () => {
      if (cloudSyncTimer.current) window.clearTimeout(cloudSyncTimer.current);
    };
  }, [state, user]);

  const forceCloudSync = useCallback(async () => {
    if (!user || !supabase) {
      pushToast('Connect Supabase and sign in to sync across devices.', 'warning');
      return;
    }
    setSyncStatus('syncing');
    const { error } = await saveRemoteState(user.id, state);
    if (error) {
      setSyncStatus('error');
      setSyncError(error);
      pushToast(`Sync failed: ${error}`, 'error');
    } else {
      setSyncStatus('synced');
      setSyncError(null);
      pushToast('Cloud backup saved.', 'success');
    }
  }, [pushToast, state, user]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase credentials are not configured.' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase credentials are not configured.' };
    const { error } = await supabase.auth.signUp({ email, password });
    return { error: error?.message ?? null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setSyncStatus('local-only');
    pushToast('Signed out. Local persistence stays active.', 'info');
  }, [pushToast]);

  // Compute authoritative XP & progressive level info from deduplicated ledger
  const totalPoints = useMemo(
    () => sumXpLedger(state.xpLedger, state.pointsBonus),
    [state.pointsBonus, state.xpLedger]
  );

  const levelInfo = useMemo(() => computeLevelInfo(totalPoints), [totalPoints]);

  // Detect genuine achievement unlocks (persisted once!)
  useEffect(() => {
    const newlyUnlocked: string[] = [];
    for (const def of ACHIEVEMENTS) {
      if (state.unlockedAchievements[def.id]) continue;
      if (def.evaluate(state).unlocked) {
        newlyUnlocked.push(def.id);
      }
    }
    if (newlyUnlocked.length > 0) {
      const now = new Date().toISOString();
      setState((prev) => {
        const nextMap = { ...prev.unlockedAchievements };
        for (const id of newlyUnlocked) {
          if (!nextMap[id]) nextMap[id] = now;
        }
        return { ...prev, unlockedAchievements: nextMap, updatedAt: now };
      });
      const firstDef = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0]);
      if (firstDef) {
        pushToast(`Achievement unlocked: ${firstDef.title}!`, 'success');
      }
      if (state.notifications.celebrateConfetti) firePastelConfetti();
    }
  }, [state, pushToast]);

  // Detect genuine level-ups (never fires twice for same level)
  useEffect(() => {
    if (levelInfo.level > (state.lastCelebratedLevel || 1)) {
      setState((prev) => ({
        ...prev,
        lastCelebratedLevel: levelInfo.level,
      }));
      setLevelUpBanner({ level: levelInfo.level, title: levelInfo.title });
      if (state.notifications.celebrateConfetti) firePastelConfetti();
      window.setTimeout(() => {
        setLevelUpBanner((curr) => (curr?.level === levelInfo.level ? null : curr));
      }, 5200);
    }
  }, [levelInfo.level, levelInfo.title, state.lastCelebratedLevel, state.notifications.celebrateConfetti]);

  const touch = (prev: PlannerState): PlannerState => ({
    ...prev,
    updatedAt: new Date().toISOString(),
  });

  const getDailyEntry = useCallback(
    (date = selectedDate): DailyEntry => state.dailyEntries[date] ?? createEmptyDailyEntry(date),
    [selectedDate, state.dailyEntries]
  );

  const updateDailyEntry = useCallback((date: string, patch: Partial<DailyEntry>) => {
    setState((prev) => {
      const existing = prev.dailyEntries[date] ?? createEmptyDailyEntry(date);
      const nextEntry: DailyEntry = { ...existing, ...patch, date };
      let nextLedger = prev.xpLedger;

      // Mood check-in XP (idempotent per date)
      if (nextEntry.mood) {
        nextLedger = setXpEntry(nextLedger, `mood:${date}`, XP_VALUES.MOOD_LOG, `Mood check-in (${date})`);
      } else {
        nextLedger = removeXpEntry(nextLedger, `mood:${date}`);
      }

      // Journal XP (idempotent per date, requires 10+ chars)
      if ((nextEntry.journal || '').trim().length >= 10) {
        nextLedger = setXpEntry(nextLedger, `journal:${date}`, XP_VALUES.JOURNAL_ENTRY, `Journal reflection (${date})`);
      }

      // Hydration goal XP (idempotent per date, requires 8+ glasses)
      if ((nextEntry.waterGlasses || 0) >= 8) {
        nextLedger = setXpEntry(nextLedger, `water8:${date}`, XP_VALUES.WATER_GOAL_8, `8 glasses hydration (${date})`);
      }

      return touch({
        ...prev,
        dailyEntries: {
          ...prev.dailyEntries,
          [date]: nextEntry,
        },
        xpLedger: nextLedger,
      });
    });
  }, []);

  const logFocusSession = useCallback((date: string, minutes: number) => {
    setState((prev) => {
      const existing = prev.dailyEntries[date] ?? createEmptyDailyEntry(date);
      const nextMins = (existing.focusMinutes || 0) + minutes;
      const sessionKey = `focus:${date}:${Date.now()}`;
      const nextLedger = setXpEntry(
        prev.xpLedger,
        sessionKey,
        XP_VALUES.FOCUS_SESSION,
        `Focus session: ${minutes}m (${date})`
      );
      return touch({
        ...prev,
        dailyEntries: {
          ...prev.dailyEntries,
          [date]: { ...existing, focusMinutes: nextMins },
        },
        xpLedger: nextLedger,
      });
    });
  }, []);

  const toggleHabit = useCallback((date: string, habitId: string) => {
    setState((prev) => {
      const existing = prev.dailyEntries[date] ?? createEmptyDailyEntry(date);
      const has = existing.completedHabitIds.includes(habitId);
      const nextIds = has
        ? existing.completedHabitIds.filter((id) => id !== habitId)
        : [...existing.completedHabitIds, habitId];

      const key = `habit:${date}:${habitId}`;
      const habit = prev.habits.find((h) => h.id === habitId);
      const nextLedger = has
        ? removeXpEntry(prev.xpLedger, key)
        : setXpEntry(
            prev.xpLedger,
            key,
            XP_VALUES.HABIT_COMPLETE,
            `Habit done: ${habit?.title || 'Daily ritual'} (${date})`
          );

      return touch({
        ...prev,
        dailyEntries: {
          ...prev.dailyEntries,
          [date]: { ...existing, completedHabitIds: nextIds },
        },
        xpLedger: nextLedger,
      });
    });
  }, []);

  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'createdAt'>) => {
    setState((prev) =>
      touch({
        ...prev,
        habits: [
          ...prev.habits,
          { ...habit, id: makeId('hab'), createdAt: new Date().toISOString() },
        ],
      })
    );
  }, []);

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setState((prev) =>
      touch({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      })
    );
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      })
    );
  }, []);

  const addTask = useCallback((task: Omit<TodoTask, 'id' | 'createdAt' | 'completed'>) => {
    setState((prev) =>
      touch({
        ...prev,
        tasks: [
          ...prev.tasks,
          {
            ...task,
            id: makeId('task'),
            completed: false,
            createdAt: new Date().toISOString(),
          },
        ],
      })
    );
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TodoTask>) => {
    setState((prev) =>
      touch({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      })
    );
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nowCompleted = !target.completed;
      const key = `task:${id}`;
      const nextLedger = nowCompleted
        ? setXpEntry(prev.xpLedger, key, XP_VALUES.TASK_COMPLETE, `Task completed: ${target.title}`)
        : removeXpEntry(prev.xpLedger, key);

      return touch({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: nowCompleted } : t)),
        xpLedger: nextLedger,
      });
    });
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        xpLedger: removeXpEntry(prev.xpLedger, `task:${id}`),
      })
    );
  }, []);

  const addEvent = useCallback((event: Omit<CalendarEvent, 'id'>) => {
    setState((prev) =>
      touch({
        ...prev,
        events: [...prev.events, { ...event, id: makeId('evt') }],
      })
    );
  }, []);

  const updateEvent = useCallback((id: string, patch: Partial<CalendarEvent>) => {
    setState((prev) =>
      touch({
        ...prev,
        events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      })
    );
  }, []);

  const deleteEvent = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      })
    );
  }, []);

  const addTimetableSlot = useCallback((slot: Omit<TimetableSlot, 'id'>) => {
    setState((prev) =>
      touch({
        ...prev,
        timetable: [...prev.timetable, { ...slot, id: makeId('tt') }],
      })
    );
  }, []);

  const updateTimetableSlot = useCallback((id: string, patch: Partial<TimetableSlot>) => {
    setState((prev) =>
      touch({
        ...prev,
        timetable: prev.timetable.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      })
    );
  }, []);

  const deleteTimetableSlot = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        timetable: prev.timetable.filter((s) => s.id !== id),
      })
    );
  }, []);

  const addGoal = useCallback((goal: Omit<Goal, 'id' | 'createdAt'>) => {
    setState((prev) =>
      touch({
        ...prev,
        goals: [
          ...prev.goals,
          { ...goal, id: makeId('goal'), createdAt: new Date().toISOString() },
        ],
      })
    );
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setState((prev) => {
      let nextLedger = prev.xpLedger;
      if (patch.milestones) {
        const goal = prev.goals.find((g) => g.id === id);
        for (const ms of patch.milestones) {
          const key = `milestone:${id}:${ms.id}`;
          if (ms.completed) {
            nextLedger = setXpEntry(
              nextLedger,
              key,
              XP_VALUES.MILESTONE_COMPLETE,
              `Milestone: ${ms.title} (${goal?.title?.slice(0, 28) || 'Goal'})`
            );
          } else {
            nextLedger = removeXpEntry(nextLedger, key);
          }
        }
      }
      return touch({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
        xpLedger: nextLedger,
      });
    });
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
      })
    );
  }, []);

  const addTransaction = useCallback((tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    setState((prev) =>
      touch({
        ...prev,
        transactions: [
          { ...tx, id: makeId('tx'), createdAt: new Date().toISOString() },
          ...prev.transactions,
        ],
      })
    );
  }, []);

  const updateTransaction = useCallback((id: string, patch: Partial<Transaction>) => {
    setState((prev) =>
      touch({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      })
    );
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      })
    );
  }, []);

  const updateBudget = useCallback((patch: Partial<BudgetSettings>) => {
    setState((prev) =>
      touch({
        ...prev,
        budget: { ...prev.budget, ...patch },
      })
    );
  }, []);

  const addContentPost = useCallback((post: Omit<ContentPost, 'id' | 'createdAt'>) => {
    setState((prev) =>
      touch({
        ...prev,
        contentPosts: [
          { ...post, id: makeId('post'), createdAt: new Date().toISOString() },
          ...prev.contentPosts,
        ],
      })
    );
  }, []);

  const updateContentPost = useCallback((id: string, patch: Partial<ContentPost>) => {
    setState((prev) =>
      touch({
        ...prev,
        contentPosts: prev.contentPosts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      })
    );
  }, []);

  const deleteContentPost = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        contentPosts: prev.contentPosts.filter((p) => p.id !== id),
      })
    );
  }, []);

  const addVisionItem = useCallback((item: Omit<VisionItem, 'id' | 'createdAt'>) => {
    setState((prev) =>
      touch({
        ...prev,
        visionItems: [
          ...prev.visionItems,
          { ...item, id: makeId('vis'), createdAt: new Date().toISOString() },
        ],
      })
    );
  }, []);

  const updateVisionItem = useCallback((id: string, patch: Partial<VisionItem>) => {
    setState((prev) =>
      touch({
        ...prev,
        visionItems: prev.visionItems.map((v) => (v.id === id ? { ...v, ...patch } : v)),
      })
    );
  }, []);

  const deleteVisionItem = useCallback((id: string) => {
    setState((prev) =>
      touch({
        ...prev,
        visionItems: prev.visionItems.filter((v) => v.id !== id),
      })
    );
  }, []);

  const updateMonthlyReset = useCallback((month: number, patch: Partial<MonthlyReset>) => {
    const key = getMonthKey(2027, month);
    setState((prev) => {
      const existing = prev.monthlyResets[key] ?? createEmptyMonthlyReset(month, 2027);
      return touch({
        ...prev,
        monthlyResets: {
          ...prev.monthlyResets,
          [key]: { ...existing, ...patch, month, year: 2027, updatedAt: new Date().toISOString() },
        },
      });
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setState((prev) => touch({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const setTheme = useCallback((theme: ThemeId) => {
    setState((prev) => touch({ ...prev, theme }));
  }, []);

  const updateNotifications = useCallback((patch: Partial<NotificationSettings>) => {
    setState((prev) =>
      touch({
        ...prev,
        notifications: { ...prev.notifications, ...patch },
      })
    );
  }, []);

  const importStateJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PlannerState>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.habits) ||
        !Array.isArray(parsed.goals)
      ) {
        return { ok: false, error: 'This file does not look like a valid Bloom 2027 backup.' };
      }
      const migrated = migrateAndNormalizeState(parsed);
      setState({ ...migrated, updatedAt: new Date().toISOString() });
      const summary = `${migrated.tasks.length} tasks · ${migrated.habits.length} habits · ${migrated.goals.length} goals · ${migrated.transactions.length} transactions`;
      return { ok: true, summary };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  const resetPlanner = useCallback(() => {
    clearLocalState();
    const fresh = createInitialState();
    setState(fresh);
    setSelectedDate(getTodayKey());
    setLevelUpBanner(null);
    pushToast('Bloom 2027 has been reset to a fresh start.', 'info');
  }, [pushToast]);

  const value: PlannerContextValue = {
    state,
    activePage,
    setActivePage,
    selectedDate,
    setSelectedDate,
    syncStatus,
    syncError,
    saveState,
    saveError,
    lastSavedAt,
    verifyAndSaveNow,
    supabaseConfigured: isSupabaseConfigured,
    user,
    authLoading,
    signIn,
    signUp,
    signOut,
    forceCloudSync,
    toasts,
    pushToast,
    dismissToast,
    levelUpBanner,
    dismissLevelUpBanner,
    getDailyEntry,
    updateDailyEntry,
    logFocusSession,
    toggleHabit,
    addHabit,
    updateHabit,
    deleteHabit,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    addEvent,
    updateEvent,
    deleteEvent,
    addTimetableSlot,
    updateTimetableSlot,
    deleteTimetableSlot,
    addGoal,
    updateGoal,
    deleteGoal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateBudget,
    addContentPost,
    updateContentPost,
    deleteContentPost,
    addVisionItem,
    updateVisionItem,
    deleteVisionItem,
    updateMonthlyReset,
    updateProfile,
    setTheme,
    updateNotifications,
    importStateJson,
    resetPlanner,
    totalPoints,
    levelInfo,
  };

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
