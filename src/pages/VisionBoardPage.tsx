import React, { useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  Move,
  Quote,
  Save,
  Trash2,
  Type,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { VisionCategory, VisionItem } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

const VISION_CATS: VisionCategory[] = [
  'Education',
  'Career',
  'Finance',
  'Wellness',
  'Lifestyle',
  'Affirmation',
];

const CARD_COLORS = ['#fde7ef', '#e5f1fd', '#e2f6ee', '#efe7fc', '#ffefe0', '#fff6d6'];

export const VisionBoardPage: React.FC = () => {
  const { state, addVisionItem, updateVisionItem, deleteVisionItem, pushToast } = usePlanner();
  const [filterCat, setFilterCat] = useState<VisionCategory | 'All'>('All');
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteType, setNoteType] = useState<'quote' | 'note'>('quote');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCat, setNoteCat] = useState<VisionCategory>('Affirmation');
  const [noteColor, setNoteColor] = useState(CARD_COLORS[0]);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const visibleItems = useMemo(
    () =>
      filterCat === 'All'
        ? state.visionItems
        : state.visionItems.filter((i) => i.category === filterCat),
    [filterCat, state.visionItems]
  );

  const startDrag = (
    e: React.PointerEvent,
    item: VisionItem,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      id: item.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current) return;
    const ds = dragState.current;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (ds.mode === 'move') {
      updateVisionItem(ds.id, {
        x: Math.max(8, ds.origX + dx),
        y: Math.max(8, ds.origY + dy),
      });
    } else {
      updateVisionItem(ds.id, {
        width: Math.max(150, Math.min(540, ds.origW + dx)),
        height: Math.max(110, Math.min(480, ds.origH + dy)),
      });
    }
  };

  const stopDrag = () => {
    dragState.current = null;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Please select a valid image file.', 'error');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      pushToast('Image is too large (max 2.5 MB) for local storage.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      addVisionItem({
        type: 'image',
        title: file.name.replace(/\.[^/.]+$/, ''),
        content: String(reader.result),
        category: filterCat === 'All' ? 'Lifestyle' : filterCat,
        x: 40 + (state.visionItems.length * 24) % 180,
        y: 40 + (state.visionItems.length * 20) % 140,
        width: 240,
        height: 220,
        rotation: (Math.random() - 0.5) * 4,
        color: '#ffffff',
      });
      pushToast('Image pinned to your Vision Board!', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      setError('Write your quote or vision note first.');
      return;
    }
    addVisionItem({
      type: noteType,
      title: noteTitle.trim() || (noteType === 'quote' ? 'Affirmation' : 'Vision Note'),
      content: noteContent.trim(),
      category: noteCat,
      x: 50 + (state.visionItems.length * 28) % 240,
      y: 50 + (state.visionItems.length * 24) % 180,
      width: 250,
      height: 150,
      rotation: (Math.random() - 0.5) * 3.5,
      color: noteColor,
    });
    setNoteModalOpen(false);
    setNoteTitle('');
    setNoteContent('');
    pushToast('Added to Vision Board.', 'success');
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              2027 Vision Board
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Drag cards to rearrange, pull the bottom-right corner to resize, and upload inspiring photos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => {
                setNoteType('quote');
                setNoteTitle('');
                setNoteContent('');
                setError('');
                setNoteModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
            >
              <Quote className="h-3.5 w-3.5 text-[var(--accent-2)]" />
              Add Quote
            </button>
            <button
              type="button"
              onClick={() => {
                setNoteType('note');
                setNoteTitle('');
                setNoteContent('');
                setError('');
                setNoteModalOpen(true);
              }}
              className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Type className="h-3.5 w-3.5" />
              Add Text
            </button>
            <button
              type="button"
              onClick={() => pushToast('Vision Board is automatically saved ✨', 'success')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#e0f6ee] px-3.5 py-2 text-xs font-semibold text-[#256b5a]"
            >
              <Save className="h-3.5 w-3.5" />
              Saved
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(['All', ...VISION_CATS] as (VisionCategory | 'All')[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filterCat === cat
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'bg-white/60 text-[var(--ink-soft)] hover:bg-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Free-Form Canvas */}
      <div
        ref={canvasRef}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrag}
        className="glass relative min-h-[580px] w-full overflow-auto rounded-[32px] p-4"
        style={{
          backgroundImage:
            'radial-gradient(rgba(165, 138, 180, 0.2) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      >
        <div className="relative min-h-[540px] min-w-[720px]">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              style={{
                left: item.x,
                top: item.y,
                width: item.width,
                height: item.height,
                transform: `rotate(${item.rotation}deg)`,
                backgroundColor: item.type === 'image' ? 'rgba(255,255,255,0.92)' : item.color,
              }}
              className="group absolute flex select-none flex-col overflow-hidden rounded-[22px] border-2 border-white/95 p-3 shadow-[0_14px_32px_-16px_rgba(95,65,112,0.28)] transition-shadow hover:z-20 hover:shadow-[0_22px_40px_-14px_rgba(95,65,112,0.34)]"
            >
              {/* Drag Bar */}
              <div
                onPointerDown={(e) => startDrag(e, item, 'move')}
                className="mb-1.5 flex cursor-grab items-center justify-between gap-2 active:cursor-grabbing"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--ink-soft)]">
                  <Move className="h-2.5 w-2.5" />
                  {item.category}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    deleteVisionItem(item.id);
                    pushToast('Removed from board.', 'info');
                  }}
                  aria-label="Delete vision item"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              {item.type === 'image' ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <img
                    src={item.content}
                    alt={item.title}
                    draggable={false}
                    className="min-h-0 w-full flex-1 rounded-2xl object-cover"
                  />
                  {item.title && (
                    <p className="mt-1.5 truncate text-center text-[11px] font-semibold text-[var(--ink-soft)]">
                      {item.title}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center px-2 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {item.title}
                  </p>
                  <p
                    className={`mt-1.5 leading-snug text-[var(--ink)] ${
                      item.type === 'quote'
                        ? 'font-display text-base italic sm:text-lg'
                        : 'text-sm font-medium'
                    }`}
                  >
                    {item.content}
                  </p>
                </div>
              )}

              {/* Resize Handle */}
              <div
                onPointerDown={(e) => startDrag(e, item, 'resize')}
                title="Drag to resize"
                className="absolute bottom-1.5 right-1.5 h-5 w-5 cursor-nwse-resize rounded-br-xl border-b-2 border-r-2 border-[var(--ink-muted)]/50 opacity-50 transition hover:opacity-100"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Add Quote / Note Modal */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={noteType === 'quote' ? 'Add Inspirational Quote' : 'Add Vision Note'}
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Label</label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder={noteType === 'quote' ? 'e.g., Morning Mantra' : 'e.g., Dream Workspace'}
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
              {noteType === 'quote' ? 'Quote' : 'Text'}
            </label>
            <textarea
              value={noteContent}
              onChange={(e) => {
                setNoteContent(e.target.value);
                setError('');
              }}
              rows={3}
              placeholder="Write something hopeful for your 2027 self..."
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            {error && <p className="mt-1 text-xs text-[#b94466]">{error}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Category</label>
              <select
                value={noteCat}
                onChange={(e) => setNoteCat(e.target.value as VisionCategory)}
                className="bloom-input w-full rounded-2xl px-3 py-2 text-sm"
              >
                {VISION_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Card Colour</label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CARD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNoteColor(c)}
                    className={`h-7 w-7 rounded-full border-2 ${
                      noteColor === c ? 'border-[var(--ink)]' : 'border-white'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
              Pin to Board
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
