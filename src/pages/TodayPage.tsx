import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Droplets,
  Edit3,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import {
  computeHabitStreak,
  computeLongestHabitStreak,
  computeWeeklyHabitRate,
  formatLongDate,
  getGreeting,
  getTodayKey,
} from '../lib/dates';
import { XP_VALUES } from '../lib/gamification';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { firePastelConfetti } from '../lib/confetti';
import { MOOD_META, MoodId, TodoTask } from '../types/planner';
import { MountainHero } from '../components/ui/MountainHero';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Modal } from '../components/ui/Modal';

const HABIT_COLORS = ['#88c1e8', '#c4a6ec', '#f2adc2', '#87d4b8', '#f6bf93', '#f4dc85'];

export const TodayPage: React.FC = () => {
  const {
    state,
    selectedDate,
    setSelectedDate,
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
    pushToast,
    totalPoints,
    levelInfo,
    setActivePage,
  } = usePlanner();

  const todayKey = getTodayKey();
  const activeDate = selectedDate || todayKey;
  const entry = getDailyEntry(activeDate);

  // Tasks for the selected day
  const dayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === activeDate),
    [state.tasks, activeDate]
  );

  // Add/Edit Task State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TodoTask['priority']>('medium');
  const [taskCategory, setTaskCategory] = useState('Study');
  const [taskError, setTaskError] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [editingTaskPriority, setEditingTaskPriority] = useState<TodoTask['priority']>('medium');

  // Habit modal state
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCategory, setHabitCategory] = useState('Skills');
  const [habitColor, setHabitColor] = useState(HABIT_COLORS[0]);
  const [habitTarget, setHabitTarget] = useState(6);
  const [habitError, setHabitError] = useState('');

  // Focus timer state
  const [focusPreset, setFocusPreset] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Confetti guard so it celebrates when completing the last task
  const prevAllDoneRef = useRef<boolean>(false);

  const completedTasksCount = dayTasks.filter((t) => t.completed).length;
  const completedHabitsCount = state.habits.filter((h) =>
    entry.completedHabitIds.includes(h.id)
  ).length;

  const totalItems = dayTasks.length + state.habits.length;
  const doneItems = completedTasksCount + completedHabitsCount;
  const completionPct = totalItems === 0 ? 0 : Math.round((doneItems / totalItems) * 100);

  // Trigger confetti when all daily tasks are completed (and there is at least 1 task)
  useEffect(() => {
    const allTasksDone = dayTasks.length > 0 && completedTasksCount === dayTasks.length;
    if (allTasksDone && !prevAllDoneRef.current && state.notifications.celebrateConfetti) {
      firePastelConfetti();
      pushToast('Every task completed today! So proud of you ✨', 'success');
    }
    prevAllDoneRef.current = allTasksDone;
  }, [completedTasksCount, dayTasks.length, pushToast, state.notifications.celebrateConfetti]);

  // Focus Timer interval
  useEffect(() => {
    if (!timerRunning) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          logFocusSession(activeDate, focusPreset);
          if (state.notifications.celebrateConfetti) firePastelConfetti();
          pushToast(`Focus session complete! +${focusPreset}m & +${XP_VALUES.FOCUS_SESSION} XP logged.`, 'success');
          return focusPreset * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [activeDate, focusPreset, logFocusSession, pushToast, state.notifications.celebrateConfetti, timerRunning]);

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    setFocusPreset(mins);
    setSecondsLeft(mins * 60);
  };

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  // Today's daily XP earned strictly from actions today (matching deduplicated ledger values)
  const todayPoints = useMemo(() => {
    const tPts = completedTasksCount * XP_VALUES.TASK_COMPLETE;
    const hPts = completedHabitsCount * XP_VALUES.HABIT_COMPLETE;
    const mPts = entry.mood ? XP_VALUES.MOOD_LOG : 0;
    const jPts = entry.journal.trim().length >= 10 ? XP_VALUES.JOURNAL_ENTRY : 0;
    const wPts = entry.waterGlasses >= 8 ? XP_VALUES.WATER_GOAL_8 : 0;
    const fPts = Math.floor((entry.focusMinutes || 0) / 25) * XP_VALUES.FOCUS_SESSION;
    return tPts + hPts + mPts + jPts + wPts + fPts;
  }, [completedHabitsCount, completedTasksCount, entry.focusMinutes, entry.journal, entry.mood, entry.waterGlasses]);

  // Task handlers
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskTitle.trim();
    if (!trimmed) {
      setTaskError('Write a task title first.');
      return;
    }
    setTaskError('');
    addTask({
      date: activeDate,
      title: trimmed,
      priority: taskPriority,
      category: taskCategory,
    });
    setTaskTitle('');
    pushToast('Task added to your day.', 'success');
  };

  const startEditTask = (t: TodoTask) => {
    setEditingTaskId(t.id);
    setEditingTaskTitle(t.title);
    setEditingTaskPriority(t.priority);
  };

  const saveEditTask = (id: string) => {
    if (!editingTaskTitle.trim()) return;
    updateTask(id, { title: editingTaskTitle.trim(), priority: editingTaskPriority });
    setEditingTaskId(null);
    pushToast('Task updated.', 'info');
  };

  // Habit modal handlers
  const openAddHabit = () => {
    setEditingHabitId(null);
    setHabitTitle('');
    setHabitCategory('Skills');
    setHabitColor(HABIT_COLORS[state.habits.length % HABIT_COLORS.length]);
    setHabitTarget(6);
    setHabitError('');
    setHabitModalOpen(true);
  };

  const openEditHabit = (habitId: string) => {
    const h = state.habits.find((item) => item.id === habitId);
    if (!h) return;
    setEditingHabitId(h.id);
    setHabitTitle(h.title);
    setHabitCategory(h.category);
    setHabitColor(h.color);
    setHabitTarget(h.targetDaysPerWeek);
    setHabitError('');
    setHabitModalOpen(true);
  };

  const submitHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) {
      setHabitError('Please give your habit a clear name.');
      return;
    }
    if (editingHabitId) {
      updateHabit(editingHabitId, {
        title: habitTitle.trim(),
        category: habitCategory,
        color: habitColor,
        targetDaysPerWeek: habitTarget,
      });
      pushToast('Habit updated.', 'info');
    } else {
      addHabit({
        title: habitTitle.trim(),
        category: habitCategory,
        color: habitColor,
        icon: 'sparkles',
        targetDaysPerWeek: habitTarget,
      });
      pushToast('New habit created.', 'success');
    }
    setHabitModalOpen(false);
  };

  const bestStreak = useMemo(() => {
    return state.habits.reduce(
      (max, h) => Math.max(max, computeHabitStreak(h.id, state.dailyEntries, activeDate)),
      0
    );
  }, [activeDate, state.dailyEntries, state.habits]);

  const priorityColors: Record<TodoTask['priority'], string> = {
    high: 'bg-[#fde5ee] text-[#9b3d5c]',
    medium: 'bg-[#efe8fc] text-[#614893]',
    low: 'bg-[#e3f5ee] text-[#2a6d59]',
  };

  return (
    <div className="space-y-5">
      {/* Mountain Illustration Hero */}
      <MountainHero
        greeting={getGreeting()}
        name={state.profile.name}
        dateLabel={formatLongDate(activeDate)}
        tagline={state.profile.tagline}
        completionPct={completionPct}
        points={todayPoints}
        totalXp={totalPoints}
        level={levelInfo.level}
        levelTitle={levelInfo.title}
      >
        <input
          type="date"
          value={activeDate}
          onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          aria-label="Select date"
          className="rounded-full border border-white/85 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
        {activeDate !== todayKey && (
          <button
            type="button"
            onClick={() => setSelectedDate(todayKey)}
            className="rounded-full bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-strong)] transition hover:bg-white"
          >
            Jump to Today
          </button>
        )}
        <button
          type="button"
          onClick={() => setActivePage('goals')}
          className="rounded-full border border-white/85 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-soft)] backdrop-blur-md transition hover:bg-white hover:text-[var(--ink)]"
        >
          View 2027 Goals →
        </button>
      </MountainHero>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column (8 cols on XL) */}
        <div className="space-y-5 xl:col-span-8">
          {/* Quick Daily Progress Summary Strip */}
          <GlassCard className="p-5" delay={0.04}>
            <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <ProgressRing
                  value={completionPct}
                  size={86}
                  strokeWidth={8}
                  sublabel="done"
                />
                <div>
                  <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                    Daily Progress
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
                    {doneItems === 0 && totalItems > 0
                      ? 'Start with one small, gentle win.'
                      : totalItems === 0
                      ? 'Add your first task below to begin today.'
                      : completionPct === 100
                      ? 'Beautifully done — everything checked off.'
                      : `${doneItems} of ${totalItems} tasks & habits completed.`}
                  </p>
                </div>
              </div>

              <div className="grid w-full grid-cols-3 gap-2.5 sm:w-auto">
                <div className="rounded-2xl bg-white/60 px-3.5 py-2.5 text-center">
                  <p className="font-num text-lg font-bold text-[var(--ink)]">
                    {completedTasksCount}/{dayTasks.length}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--ink-muted)]">Tasks</p>
                </div>
                <div className="rounded-2xl bg-white/60 px-3.5 py-2.5 text-center">
                  <p className="font-num text-lg font-bold text-[var(--ink)]">
                    {completedHabitsCount}/{state.habits.length}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--ink-muted)]">Habits</p>
                </div>
                <div className="rounded-2xl bg-white/60 px-3.5 py-2.5 text-center">
                  <p className="font-num flex items-center justify-center gap-1 text-lg font-bold text-[var(--accent-strong)]">
                    <Flame className="h-4 w-4" />
                    {bestStreak}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--ink-muted)]">Best Streak</p>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* To-Do List Card */}
          <GlassCard className="p-5 sm:p-6" delay={0.08}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                  Today&apos;s Priorities
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Complete every task for a pastel celebration burst ✨
                </p>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-num text-xs font-bold text-[var(--accent-strong)]">
                {completedTasksCount}/{dayTasks.length}
              </span>
            </div>

            {/* Add Task Form */}
            <form onSubmit={handleAddTask} className="mb-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => {
                  setTaskTitle(e.target.value);
                  if (taskError) setTaskError('');
                }}
                placeholder="Add a gentle, clear task for today..."
                className="bloom-input flex-1 rounded-2xl px-4 py-2.5 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TodoTask['priority'])}
                  aria-label="Task priority"
                  className="bloom-input rounded-2xl px-3 py-2.5 text-xs font-medium"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  aria-label="Task category"
                  className="bloom-input rounded-2xl px-3 py-2.5 text-xs font-medium"
                >
                  <option>Study</option>
                  <option>Career</option>
                  <option>College</option>
                  <option>Health</option>
                  <option>Personal</option>
                </select>
                <button
                  type="submit"
                  className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add</span>
                </button>
              </div>
            </form>
            {taskError && <p className="mb-3 text-xs text-[#b94466]">{taskError}</p>}

            {/* Task Items */}
            {dayTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 px-4 py-8 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-[var(--accent)] opacity-70" />
                <p className="text-sm font-medium text-[var(--ink-soft)]">No tasks yet for this day</p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Try adding 3 meaningful priorities—keep it calm and achievable.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {dayTasks.map((task) => (
                    <motion.li
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition ${
                        task.completed
                          ? 'border-white/50 bg-white/40'
                          : 'border-white/80 bg-white/70 hover:bg-white/85'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          task.completed
                            ? 'border-transparent bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-white scale-105'
                            : 'border-[var(--glass-border-inner)] bg-white hover:border-[var(--accent)]'
                        }`}
                      >
                        {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>

                      {editingTaskId === task.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingTaskTitle}
                            onChange={(e) => setEditingTaskTitle(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEditTask(task.id)}
                            className="bloom-input flex-1 rounded-xl px-3 py-1.5 text-sm"
                            autoFocus
                          />
                          <select
                            value={editingTaskPriority}
                            onChange={(e) => setEditingTaskPriority(e.target.value as TodoTask['priority'])}
                            className="bloom-input rounded-xl px-2 py-1.5 text-xs"
                          >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => saveEditTask(task.id)}
                            className="rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="rounded-xl bg-white/80 px-2 py-1.5 text-xs text-[var(--ink-soft)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium transition ${
                                task.completed
                                  ? 'text-[var(--ink-muted)] line-through'
                                  : 'text-[var(--ink)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${priorityColors[task.priority]}`}
                              >
                                {task.priority}
                              </span>
                              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                                {task.category}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => startEditTask(task)}
                              aria-label="Edit task"
                              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteTask(task.id);
                                pushToast('Task removed.', 'info');
                              }}
                              aria-label="Delete task"
                              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </GlassCard>

          {/* Daily Habits Tracker */}
          <GlassCard className="p-5 sm:p-6" delay={0.12}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                  Daily Rituals &amp; Habits
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Customize your daily rituals and build quiet streaks
                </p>
              </div>
              <button
                type="button"
                onClick={openAddHabit}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-sm transition hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                Add Habit
              </button>
            </div>

            {state.habits.length === 0 ? (
              <p className="rounded-2xl bg-white/40 py-6 text-center text-xs text-[var(--ink-muted)]">
                Add at least one habit to start tracking streaks.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {state.habits.map((habit) => {
                  const done = entry.completedHabitIds.includes(habit.id);
                  const streak = computeHabitStreak(habit.id, state.dailyEntries, activeDate);
                  const longest = computeLongestHabitStreak(habit.id, state.dailyEntries);
                  const weekly = computeWeeklyHabitRate(habit.id, state.dailyEntries, activeDate);
                  return (
                    <motion.div
                      key={habit.id}
                      whileTap={{ scale: 0.985 }}
                      className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3.5 transition ${
                        done
                          ? 'border-white bg-white/85 shadow-sm'
                          : 'border-white/70 bg-white/55 hover:bg-white/75'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          toggleHabit(activeDate, habit.id);
                          if (!done) pushToast(`+${XP_VALUES.HABIT_COMPLETE} XP · ${habit.title}`, 'success');
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <motion.span
                          animate={done ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                          transition={{ duration: 0.34, type: 'spring', stiffness: 420 }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition"
                          style={{
                            backgroundColor: done ? habit.color : `${habit.color}33`,
                            color: done ? '#ffffff' : 'var(--ink)',
                          }}
                        >
                          {done ? (
                            <Check className="h-4 w-4 stroke-[3]" />
                          ) : (
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: habit.color }}
                            />
                          )}
                        </motion.span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-[13.5px] font-semibold ${
                              done ? 'text-[var(--ink)]' : 'text-[var(--ink-soft)]'
                            }`}
                          >
                            {habit.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent-strong)]">
                              <Flame className="h-3 w-3" />
                              {streak}d
                            </span>
                            <span>·</span>
                            <span>best {longest}d</span>
                            <span>·</span>
                            <span>{weekly.pct}% wk</span>
                          </div>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5 opacity-75 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => openEditHabit(habit.id)}
                          aria-label="Edit habit"
                          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteHabit(habit.id);
                            pushToast('Habit removed.', 'info');
                          }}
                          aria-label="Delete habit"
                          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </GlassCard>

          {/* Daily Journal */}
          <GlassCard className="p-5 sm:p-6" delay={0.16}>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1eafe] text-[#6d52a8]">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                    Daily Journal
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Autosaves softly as you write · linked to Year in Dots
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {entry.journal.length} chars
              </span>
            </div>
            <textarea
              value={entry.journal}
              onChange={(e) => updateDailyEntry(activeDate, { journal: e.target.value })}
              rows={4}
              placeholder="What felt gentle today? What small step moved you closer to MSc PSGR, your Data Analyst role, or calm discipline?"
              className="bloom-input w-full resize-y rounded-2xl p-4 text-sm leading-relaxed"
            />
          </GlassCard>
        </div>

        {/* Right Column (4 cols on XL) */}
        <div className="space-y-5 xl:col-span-4">
          {/* Mood Picker (5 Moods) */}
          <GlassCard className="p-5" delay={0.1}>
            <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
              How are you feeling?
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Updates your 2027 Year in Dots automatically
            </p>
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {(Object.keys(MOOD_META) as MoodId[]).map((mId) => {
                const m = MOOD_META[mId];
                const selected = entry.mood === mId;
                return (
                  <motion.button
                    key={mId}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      updateDailyEntry(activeDate, { mood: mId });
                      pushToast(`Mood saved: ${m.label} ${m.emoji}`, 'info');
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 transition ${
                      selected
                        ? 'border-white shadow-sm ring-2 ring-[var(--accent)]'
                        : 'border-white/60 bg-white/50 hover:bg-white/80'
                    }`}
                    style={selected ? { backgroundColor: m.bg } : undefined}
                  >
                    <span className="text-xl leading-none">{m.emoji}</span>
                    <span
                      className="text-[10px] font-semibold"
                      style={{ color: selected ? m.color : 'var(--ink-soft)' }}
                    >
                      {m.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </GlassCard>

          {/* 8-Glass Water Tracker */}
          <GlassCard className="p-5" delay={0.14}>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dff0fc] text-[#3a7cb0]">
                  <Droplets className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                    Hydration
                  </h3>
                  <p className="text-[11px] text-[var(--ink-muted)]">Goal: 8 glasses today</p>
                </div>
              </div>
              <span className="font-num text-lg font-bold text-[#3a7cb0]">
                {entry.waterGlasses}/8
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 8 }).map((_, idx) => {
                const glassNum = idx + 1;
                const filled = entry.waterGlasses >= glassNum;
                return (
                  <motion.button
                    key={glassNum}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() =>
                      updateDailyEntry(activeDate, {
                        waterGlasses: entry.waterGlasses === glassNum ? glassNum - 1 : glassNum,
                      })
                    }
                    className={`relative flex h-12 items-end justify-center overflow-hidden rounded-2xl border transition ${
                      filled
                        ? 'border-[#8bc5eb] bg-gradient-to-t from-[#8bc5eb] to-[#cce7fa]'
                        : 'border-white/75 bg-white/55 hover:bg-white/80'
                    }`}
                    aria-label={`Glass ${glassNum}`}
                  >
                    <Droplets
                      className={`mb-3 h-4 w-4 transition ${
                        filled ? 'text-white' : 'text-[#8db9d8]'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/70">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#87c3ec] to-[#87d4b8]"
                animate={{ width: `${Math.min(100, (entry.waterGlasses / 8) * 100)}%` }}
                transition={{ duration: 0.45 }}
              />
            </div>
          </GlassCard>

          {/* Focus Timer */}
          <GlassCard className="p-5" delay={0.18}>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                  <Timer className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                    Focus Timer
                  </h3>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {entry.focusMinutes || 0}m focused today
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                {[15, 25, 50].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectPreset(m)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                      focusPreset === m
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-white/65 text-[var(--ink-soft)] hover:bg-white'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-white/80 bg-white/55 py-5">
              <span className="font-num text-4xl font-bold tracking-tight text-[var(--ink)]">
                {formattedTimer}
              </span>
              <p className="mt-1 text-[11px] font-medium text-[var(--ink-muted)]">
                {timerRunning ? 'Stay gently present · phone face down' : 'Ready for a calm deep-work block'}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {timerRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(focusPreset * 60);
                  }}
                  aria-label="Reset timer"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/80 text-[var(--ink-soft)] hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </GlassCard>

          {/* Points & Level Card */}
          <GlassCard className="p-5" delay={0.22}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Daily &amp; Total Points
                </p>
                <h3 className="font-display mt-0.5 text-lg font-semibold text-[var(--ink)]">
                  Level {levelInfo.level} · {levelInfo.title}
                </h3>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fce4ef] to-[#e9e1fc] text-[var(--accent-strong)]">
                <Sparkles className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="font-num text-2xl font-bold text-[var(--ink)]">
                  <AnimatedNumber value={totalPoints} />
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">total verified XP</p>
              </div>
              <div className="text-right">
                <p className="font-num text-lg font-bold text-[var(--accent-strong)]">
                  +<AnimatedNumber value={todayPoints} />
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">XP today</p>
              </div>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/75">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }}
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPct}%` }}
                transition={{ duration: 0.7 }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span>{levelInfo.progressPct}% toward Lv {levelInfo.level + 1}</span>
              <button
                type="button"
                onClick={() => setActivePage('achievements')}
                className="font-semibold text-[var(--accent-strong)] hover:underline"
              >
                Rewards →
              </button>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Add/Edit Habit Modal */}
      <Modal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        title={editingHabitId ? 'Edit Habit' : 'Create a New Habit'}
        subtitle="Small daily rituals create strong, lasting change."
      >
        <form onSubmit={submitHabit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
              Habit Title
            </label>
            <input
              type="text"
              value={habitTitle}
              onChange={(e) => {
                setHabitTitle(e.target.value);
                setHabitError('');
              }}
              placeholder="e.g., Practice SQL queries (30m)"
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            {habitError && <p className="mt-1 text-xs text-[#b94466]">{habitError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Category
              </label>
              <select
                value={habitCategory}
                onChange={(e) => setHabitCategory(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                <option>Skills</option>
                <option>Career</option>
                <option>Health</option>
                <option>Discipline</option>
                <option>Growth</option>
                <option>Wellness</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Days / Week
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={habitTarget}
                onChange={(e) => setHabitTarget(Math.max(1, Math.min(7, Number(e.target.value) || 1)))}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink-soft)]">
              Pastel Colour
            </label>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setHabitColor(c)}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    habitColor === c ? 'scale-110 border-[var(--ink)]' : 'border-white'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Choose colour ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHabitModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)] hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold"
            >
              {editingHabitId ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
