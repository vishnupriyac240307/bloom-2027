import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Edit3,
  Minus,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { formatShortDate, makeId } from '../lib/dates';
import { Goal, GoalCategory } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Modal } from '../components/ui/Modal';

const GOAL_CATEGORIES: GoalCategory[] = [
  'Education',
  'Career',
  'Finance',
  'Health',
  'Personal Development',
];

const CAT_COLORS: Record<GoalCategory, string> = {
  Education: '#88b9e6',
  Career: '#f2a4bc',
  Finance: '#8ad8bd',
  Health: '#f5be93',
  'Personal Development': '#c3adeb',
};

export const GoalsPage: React.FC = () => {
  const { state, addGoal, updateGoal, deleteGoal, pushToast } = usePlanner();
  const [filter, setFilter] = useState<GoalCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Education');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});

  const visibleGoals = useMemo(
    () => (filter === 'All' ? state.goals : state.goals.filter((g) => g.category === filter)),
    [filter, state.goals]
  );

  const overallCompletion = useMemo(() => {
    if (state.goals.length === 0) return 0;
    const sum = state.goals.reduce((acc, g) => acc + g.progress, 0);
    return Math.round(sum / state.goals.length);
  }, [state.goals]);

  const openAdd = () => {
    setEditingGoalId(null);
    setTitle('');
    setDesc('');
    setCategory('Education');
    setTargetDate('2027-12-31');
    setProgress(0);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingGoalId(g.id);
    setTitle(g.title);
    setDesc(g.description);
    setCategory(g.category);
    setTargetDate(g.targetDate);
    setProgress(g.progress);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a goal title.');
      return;
    }
    if (editingGoalId) {
      updateGoal(editingGoalId, {
        title: title.trim(),
        description: desc.trim(),
        category,
        targetDate,
        progress: Math.max(0, Math.min(100, progress)),
        color: CAT_COLORS[category],
      });
      pushToast('Goal updated.', 'info');
    } else {
      addGoal({
        title: title.trim(),
        description: desc.trim(),
        category,
        targetDate,
        progress: Math.max(0, Math.min(100, progress)),
        color: CAT_COLORS[category],
        milestones: [],
      });
      pushToast('New 2027 goal added!', 'success');
    }
    setModalOpen(false);
  };

  const adjustProgress = (goal: Goal, delta: number) => {
    const next = Math.max(0, Math.min(100, goal.progress + delta));
    updateGoal(goal.id, { progress: next });
  };

  const toggleMilestone = (goal: Goal, msId: string) => {
    const updated = goal.milestones.map((m) =>
      m.id === msId ? { ...m, completed: !m.completed } : m
    );
    const done = updated.filter((m) => m.completed).length;
    const autoPct = updated.length > 0 ? Math.round((done / updated.length) * 100) : goal.progress;
    updateGoal(goal.id, { milestones: updated, progress: autoPct });
  };

  const addMilestone = (goal: Goal) => {
    const text = (newMilestoneText[goal.id] || '').trim();
    if (!text) return;
    updateGoal(goal.id, {
      milestones: [...goal.milestones, { id: makeId('ms'), title: text, completed: false }],
    });
    setNewMilestoneText((prev) => ({ ...prev, [goal.id]: '' }));
    pushToast('Milestone added.', 'success');
  };

  const removeMilestone = (goal: Goal, msId: string) => {
    updateGoal(goal.id, {
      milestones: goal.milestones.filter((m) => m.id !== msId),
    });
  };

  return (
    <div className="space-y-5">
      {/* Overall Completion Hero Card */}
      <GlassCard className="p-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <ProgressRing
              value={overallCompletion}
              size={132}
              strokeWidth={11}
              sublabel="overall"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
                2027 North Star
              </p>
              <h1 className="font-display mt-0.5 text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
                Goals &amp; Milestones
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-soft)]">
                Nothing is pre-marked as complete. Every percentage moves forward only through your real actions.
              </p>
              <p className="mt-2 font-num text-sm font-bold text-[var(--ink)]">
                {state.goals.length} active goals · {overallCompletion}% average progress
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add Goal
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="mt-5 flex flex-wrap gap-2">
          {(['All', ...GOAL_CATEGORIES] as (GoalCategory | 'All')[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === cat
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'bg-white/65 text-[var(--ink-soft)] hover:bg-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Goal Cards Grid */}
      {visibleGoals.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <Target className="mx-auto mb-3 h-8 w-8 text-[var(--accent)] opacity-70" />
          <p className="font-display text-lg font-medium text-[var(--ink)]">
            No goals in {filter}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Add a goal to start tracking milestones toward your 2027 vision.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {visibleGoals.map((goal, idx) => (
            <GlassCard key={goal.id} className="flex flex-col p-5 sm:p-6" hover delay={idx * 0.04}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10.5px] font-semibold text-[var(--ink)]"
                    style={{ backgroundColor: `${goal.color}40` }}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: goal.color }} />
                    {goal.category}
                  </span>
                  <h2 className="font-display mt-2 text-xl font-semibold leading-snug text-[var(--ink)]">
                    {goal.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                    {goal.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(goal)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/70 text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
                    aria-label="Edit goal"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteGoal(goal.id);
                      pushToast('Goal deleted.', 'info');
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/70 text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress Controls */}
              <div className="mt-5 rounded-2xl bg-white/60 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                    Target: {formatShortDate(goal.targetDate)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustProgress(goal, -5)}
                      aria-label="Decrease progress by 5 percent"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[var(--ink)] shadow-xs hover:bg-[var(--accent-soft)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[44px] text-center font-num text-base font-bold text-[var(--ink)]">
                      {goal.progress}%
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustProgress(goal, 5)}
                      aria-label="Increase progress by 5 percent"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white shadow-xs transition hover:brightness-105"
                      style={{ backgroundColor: goal.color }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/85">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: goal.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${goal.progress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Milestones */}
              <div className="mt-4 flex-1">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Milestones ({goal.milestones.filter((m) => m.completed).length}/{goal.milestones.length})
                </p>
                <ul className="space-y-1.5">
                  {goal.milestones.map((ms) => (
                    <li
                      key={ms.id}
                      className="group flex items-center gap-2.5 rounded-xl bg-white/45 px-2.5 py-2 text-xs transition hover:bg-white/80"
                    >
                      <button
                        type="button"
                        onClick={() => toggleMilestone(goal, ms.id)}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                          ms.completed ? 'border-transparent text-white' : 'border-[var(--glass-border-inner)] bg-white'
                        }`}
                        style={ms.completed ? { backgroundColor: goal.color } : undefined}
                        aria-label={`Toggle milestone ${ms.title}`}
                      >
                        {ms.completed && <Check className="h-3 w-3 stroke-[3]" />}
                      </button>
                      <span
                        className={`flex-1 ${
                          ms.completed ? 'text-[var(--ink-muted)] line-through' : 'text-[var(--ink)]'
                        }`}
                      >
                        {ms.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMilestone(goal, ms.id)}
                        className="opacity-0 transition group-hover:opacity-100 text-[var(--ink-muted)] hover:text-[#b44365]"
                        aria-label="Remove milestone"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={newMilestoneText[goal.id] || ''}
                    onChange={(e) =>
                      setNewMilestoneText((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    onKeyDown={(e) => e.key === 'Enter' && addMilestone(goal)}
                    placeholder="Add a milestone..."
                    className="bloom-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => addMilestone(goal)}
                    className="rounded-xl bg-white/80 px-3 py-1.5 text-xs font-semibold text-[var(--ink-soft)] hover:bg-white hover:text-[var(--ink)]"
                  >
                    Add
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoalId ? 'Edit Goal' : 'Create a 2027 Goal'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="e.g., Publish 4 portfolio analytics case studies"
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            {error && <p className="mt-1 text-xs text-[#b94466]">{error}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Description</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoalCategory)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
              Progress ({progress}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
              {editingGoalId ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
