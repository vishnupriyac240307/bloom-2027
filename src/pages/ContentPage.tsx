import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  PenTool,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { formatShortDate, getMonthCalendarCells, MONTH_NAMES } from '../lib/dates';
import { ContentPlatform, ContentPost, ContentStatus } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

const PLATFORMS: ContentPlatform[] = [
  'LinkedIn',
  'Instagram',
  'Portfolio',
  'Project',
  'Personal Branding',
];

const PLATFORM_STYLE: Record<ContentPlatform, { bg: string; text: string }> = {
  LinkedIn: { bg: '#e3f0fc', text: '#2f6191' },
  Instagram: { bg: '#fde5ee', text: '#993d5d' },
  Portfolio: { bg: '#efe7fc', text: '#60459c' },
  Project: { bg: '#e0f6ee', text: '#266d57' },
  'Personal Branding': { bg: '#ffefe0', text: '#915726' },
};

const STATUS_STYLE: Record<ContentStatus, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1eef5', text: '#685e73', label: 'Draft' },
  scheduled: { bg: '#fff3cc', text: '#8d661a', label: 'Scheduled' },
  published: { bg: '#dcf5ea', text: '#246b55', label: 'Published' },
};

export const ContentPage: React.FC = () => {
  const { state, addContentPost, updateContentPost, deleteContentPost, pushToast } = usePlanner();

  const [view, setView] = useState<'pipeline' | 'calendar'>('pipeline');
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | 'All'>('All');
  const [monthIdx, setMonthIdx] = useState(0);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<ContentPlatform>('LinkedIn');
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [publishDate, setPublishDate] = useState('2027-01-10');
  const [idea, setIdea] = useState('');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');

  const filteredPosts = useMemo(
    () =>
      platformFilter === 'All'
        ? state.contentPosts
        : state.contentPosts.filter((p) => p.platform === platformFilter),
    [platformFilter, state.contentPosts]
  );

  const monthCells = useMemo(() => getMonthCalendarCells(2027, monthIdx), [monthIdx]);

  const openAdd = (date = '2027-01-10', presetStatus: ContentStatus = 'draft') => {
    setEditingId(null);
    setTitle('');
    setPlatform('LinkedIn');
    setStatus(presetStatus);
    setPublishDate(date);
    setIdea('');
    setCaption('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (post: ContentPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setPlatform(post.platform);
    setStatus(post.status);
    setPublishDate(post.publishDate);
    setIdea(post.idea);
    setCaption(post.caption);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a post title or idea headline.');
      return;
    }
    const payload = {
      title: title.trim(),
      platform,
      status,
      publishDate,
      idea: idea.trim(),
      caption: caption.trim(),
      tags: [],
    };
    if (editingId) {
      updateContentPost(editingId, payload);
      pushToast('Content post updated.', 'info');
    } else {
      addContentPost(payload);
      pushToast('Content idea saved.', 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              Content &amp; Brand Studio
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Plan LinkedIn posts, Instagram reels, portfolio updates, and data analytics projects.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-white/65 p-1">
              <button
                type="button"
                onClick={() => setView('pipeline')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  view === 'pipeline' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-soft)]'
                }`}
              >
                Pipeline
              </button>
              <button
                type="button"
                onClick={() => setView('calendar')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  view === 'calendar' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-soft)]'
                }`}
              >
                Calendar
              </button>
            </div>
            <button
              type="button"
              onClick={() => openAdd()}
              className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              New Idea
            </button>
          </div>
        </div>

        {/* Platform Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(['All', ...PLATFORMS] as (ContentPlatform | 'All')[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatformFilter(p)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                platformFilter === p
                  ? 'bg-white text-[var(--ink)] shadow-sm ring-1 ring-[var(--accent)]/40'
                  : 'bg-white/50 text-[var(--ink-soft)] hover:bg-white/80'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </GlassCard>

      {view === 'pipeline' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {(['draft', 'scheduled', 'published'] as ContentStatus[]).map((st) => {
            const posts = filteredPosts
              .filter((p) => p.status === st)
              .sort((a, b) => a.publishDate.localeCompare(b.publishDate));
            const sMeta = STATUS_STYLE[st];
            return (
              <GlassCard key={st} className="flex flex-col p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-semibold"
                      style={{ backgroundColor: sMeta.bg, color: sMeta.text }}
                    >
                      {sMeta.label}
                    </span>
                    <span className="font-num text-xs font-bold text-[var(--ink-muted)]">
                      {posts.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdd('2027-01-10', st)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-[var(--accent)] hover:bg-white"
                    aria-label={`Add ${st} post`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {posts.length === 0 ? (
                  <div className="flex-1 rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/30 px-4 py-10 text-center">
                    <PenTool className="mx-auto mb-2 h-5 w-5 text-[var(--accent)] opacity-60" />
                    <p className="text-xs text-[var(--ink-muted)]">No {sMeta.label.toLowerCase()} posts yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {posts.map((post) => {
                      const pMeta = PLATFORM_STYLE[post.platform];
                      return (
                        <div
                          key={post.id}
                          className="group rounded-2xl border border-white/80 bg-white/70 p-4 shadow-xs transition hover:bg-white"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                              style={{ backgroundColor: pMeta.bg, color: pMeta.text }}
                            >
                              {post.platform}
                            </span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(post)}
                                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-strong)]"
                                aria-label="Edit post"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteContentPost(post.id);
                                  pushToast('Post deleted.', 'info');
                                }}
                                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                                aria-label="Delete post"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <h3 className="font-display mt-2 text-base font-semibold text-[var(--ink)]">
                            {post.title}
                          </h3>
                          {post.idea && (
                            <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-soft)]">
                              {post.idea}
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[var(--accent)]" />
                              {formatShortDate(post.publishDate)}
                            </span>
                            <select
                              value={post.status}
                              onChange={(e) =>
                                updateContentPost(post.id, {
                                  status: e.target.value as ContentStatus,
                                })
                              }
                              aria-label="Change status"
                              className="rounded-lg border border-[var(--glass-border-inner)] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink)]"
                            >
                              <option value="draft">Draft</option>
                              <option value="scheduled">Scheduled</option>
                              <option value="published">Published</option>
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonthIdx((m) => (m === 0 ? 11 : m - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/75"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              {MONTH_NAMES[monthIdx]} 2027 Content Calendar
            </h2>
            <button
              type="button"
              onClick={() => setMonthIdx((m) => (m === 11 ? 0 : m + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/75"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 text-center text-[11px] font-semibold text-[var(--ink-muted)]">
                {d}
              </div>
            ))}
            {monthCells.map((cell) => {
              const items = filteredPosts.filter((p) => p.publishDate === cell.dateKey);
              return (
                <div
                  key={cell.dateKey}
                  onClick={() => openAdd(cell.dateKey)}
                  className={`min-h-[84px] cursor-pointer rounded-2xl border p-2 transition hover:bg-white/85 ${
                    cell.inMonth ? 'border-white/75 bg-white/55' : 'border-white/35 bg-white/20 opacity-50'
                  }`}
                >
                  <span className="font-num text-xs font-bold text-[var(--ink)]">{cell.day}</span>
                  <div className="mt-1 space-y-1">
                    {items.map((p) => {
                      const pm = PLATFORM_STYLE[p.platform];
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(p);
                          }}
                          className="block w-full truncate rounded-lg px-1.5 py-0.5 text-left text-[10px] font-semibold"
                          style={{ backgroundColor: pm.bg, color: pm.text }}
                        >
                          {p.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Post Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Content Post' : 'New Content Idea'}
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
              placeholder="e.g., My first Power BI sales dashboard breakdown"
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            {error && <p className="mt-1 text-xs text-[#b94466]">{error}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                className="bloom-input w-full rounded-2xl px-2.5 py-2 text-xs"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="bloom-input w-full rounded-2xl px-2.5 py-2 text-xs"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Publish Date</label>
              <input
                type="date"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="bloom-input w-full rounded-2xl px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Idea / Hook Notes</label>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={2}
              placeholder="Core lesson, story arc, or visual concept..."
              className="bloom-input w-full rounded-2xl px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Caption / Draft Copy</label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              placeholder="Write your LinkedIn post or Instagram caption here..."
              className="bloom-input w-full rounded-2xl px-3.5 py-2 text-sm"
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
              {editingId ? 'Save Changes' : 'Save Idea'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
