import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import {
  DAY_NAMES,
  DAY_SHORT,
  formatLongDate,
  formatShortDate,
  getMonthCalendarCells,
  getWeekDates,
  MONTH_NAMES,
  parseDateKey,
  toDateKey,
} from '../lib/dates';
import {
  CalendarEvent,
  EVENT_CATEGORY_META,
  EventCategory,
  TimetableSlot,
} from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

export const CalendarPage: React.FC = () => {
  const {
    state,
    addEvent,
    updateEvent,
    deleteEvent,
    addTimetableSlot,
    updateTimetableSlot,
    deleteTimetableSlot,
    pushToast,
  } = usePlanner();

  const [tab, setTab] = useState<'calendar' | 'timetable'>('calendar');
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [year, setYear] = useState(2027);
  const [monthIdx, setMonthIdx] = useState(0); // January 2027
  const [weekAnchor, setWeekAnchor] = useState('2027-01-04');
  const [filterCat, setFilterCat] = useState<EventCategory | 'all'>('all');

  // Event modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evtDate, setEvtDate] = useState('2027-01-01');
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtStart, setEvtStart] = useState('10:00');
  const [evtEnd, setEvtEnd] = useState('11:00');
  const [evtCategory, setEvtCategory] = useState<EventCategory>('exam');
  const [evtError, setEvtError] = useState('');

  // Timetable modal
  const [ttModalOpen, setTtModalOpen] = useState(false);
  const [editingTtId, setEditingTtId] = useState<string | null>(null);
  const [ttDay, setTtDay] = useState(1);
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('17:00');
  const [ttTitle, setTtTitle] = useState('');
  const [ttLocation, setTtLocation] = useState('');
  const [ttCat, setTtCat] = useState<TimetableSlot['category']>('college');

  const filteredEvents = useMemo(
    () =>
      filterCat === 'all'
        ? state.events
        : state.events.filter((e) => e.category === filterCat),
    [filterCat, state.events]
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    filteredEvents.forEach((evt) => {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    });
    return map;
  }, [filteredEvents]);

  const monthCells = useMemo(() => getMonthCalendarCells(year, monthIdx), [year, monthIdx]);
  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);

  const prevMonth = () => {
    if (monthIdx === 0) {
      setMonthIdx(11);
      setYear((y) => y - 1);
    } else {
      setMonthIdx((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (monthIdx === 11) {
      setMonthIdx(0);
      setYear((y) => y + 1);
    } else {
      setMonthIdx((m) => m + 1);
    }
  };

  const shiftWeek = (delta: number) => {
    const d = parseDateKey(weekAnchor);
    d.setDate(d.getDate() + delta * 7);
    setWeekAnchor(toDateKey(d));
  };

  const openNewEvent = (dateKey: string) => {
    setEditingEventId(null);
    setEvtDate(dateKey);
    setEvtTitle('');
    setEvtDesc('');
    setEvtStart('10:00');
    setEvtEnd('11:00');
    setEvtCategory('personal');
    setEvtError('');
    setEventModalOpen(true);
  };

  const openEditEvent = (evt: CalendarEvent) => {
    setEditingEventId(evt.id);
    setEvtDate(evt.date);
    setEvtTitle(evt.title);
    setEvtDesc(evt.description || '');
    setEvtStart(evt.startTime || '');
    setEvtEnd(evt.endTime || '');
    setEvtCategory(evt.category);
    setEvtError('');
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim()) {
      setEvtError('Please enter an event title.');
      return;
    }
    if (!evtDate) {
      setEvtError('Please pick a date.');
      return;
    }
    const payload = {
      date: evtDate,
      title: evtTitle.trim(),
      description: evtDesc.trim(),
      startTime: evtStart || undefined,
      endTime: evtEnd || undefined,
      category: evtCategory,
    };
    if (editingEventId) {
      updateEvent(editingEventId, payload);
      pushToast('Event updated.', 'info');
    } else {
      addEvent(payload);
      pushToast('Event added to 2027 calendar.', 'success');
    }
    setEventModalOpen(false);
  };

  const openNewSlot = (dayOfWeek: number) => {
    setEditingTtId(null);
    setTtDay(dayOfWeek);
    setTtStart('09:00');
    setTtEnd('17:00');
    setTtTitle('');
    setTtLocation('');
    setTtCat('study');
    setTtModalOpen(true);
  };

  const openEditSlot = (slot: TimetableSlot) => {
    setEditingTtId(slot.id);
    setTtDay(slot.dayOfWeek);
    setTtStart(slot.startTime);
    setTtEnd(slot.endTime);
    setTtTitle(slot.title);
    setTtLocation(slot.location || '');
    setTtCat(slot.category);
    setTtModalOpen(true);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttTitle.trim()) return;
    if (editingTtId) {
      updateTimetableSlot(editingTtId, {
        dayOfWeek: ttDay,
        startTime: ttStart,
        endTime: ttEnd,
        title: ttTitle.trim(),
        location: ttLocation.trim(),
        category: ttCat,
      });
      pushToast('Timetable slot updated.', 'info');
    } else {
      addTimetableSlot({
        dayOfWeek: ttDay,
        startTime: ttStart,
        endTime: ttEnd,
        title: ttTitle.trim(),
        location: ttLocation.trim(),
        category: ttCat,
      });
      pushToast('Added to weekly timetable.', 'success');
    }
    setTtModalOpen(false);
  };

  const upcomingEvents = useMemo(
    () =>
      [...filteredEvents].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8),
    [filteredEvents]
  );

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <GlassCard className="p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              2027 Calendar &amp; Schedule
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Click any date to add exams, assignments, deadlines, or personal plans.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-white/65 p-1">
              <button
                type="button"
                onClick={() => setTab('calendar')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  tab === 'calendar' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-soft)]'
                }`}
              >
                Calendar
              </button>
              <button
                type="button"
                onClick={() => setTab('timetable')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  tab === 'timetable' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-soft)]'
                }`}
              >
                College Timetable
              </button>
            </div>
            <button
              type="button"
              onClick={() => openNewEvent(`${year}-${String(monthIdx + 1).padStart(2, '0')}-01`)}
              className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Event
            </button>
          </div>
        </div>
      </GlassCard>

      {tab === 'calendar' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-9">
            <GlassCard className="p-4 sm:p-6">
              {/* Nav Bar */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={viewMode === 'month' ? prevMonth : () => shiftWeek(-1)}
                    aria-label="Previous"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/75 text-[var(--ink)] hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <h2 className="min-w-[165px] text-center font-display text-xl font-semibold text-[var(--ink)]">
                    {viewMode === 'month'
                      ? `${MONTH_NAMES[monthIdx]} ${year}`
                      : `Week of ${formatShortDate(weekDates[0])}`}
                  </h2>
                  <button
                    type="button"
                    onClick={viewMode === 'month' ? nextMonth : () => shiftWeek(1)}
                    aria-label="Next"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/75 text-[var(--ink)] hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filterCat}
                    onChange={(e) => setFilterCat(e.target.value as EventCategory | 'all')}
                    aria-label="Filter by category"
                    className="bloom-input rounded-full px-3 py-1.5 text-xs font-medium"
                  >
                    <option value="all">All categories</option>
                    {(Object.keys(EVENT_CATEGORY_META) as EventCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {EVENT_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                  <div className="inline-flex rounded-full bg-white/65 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('month')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        viewMode === 'month' ? 'bg-white text-[var(--ink)] shadow-sm' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('week')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        viewMode === 'week' ? 'bg-white text-[var(--ink)] shadow-sm' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      Week
                    </button>
                  </div>
                </div>
              </div>

              {viewMode === 'month' ? (
                <>
                  <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
                    {DAY_SHORT.map((d) => (
                      <div
                        key={d}
                        className="py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {monthCells.map((cell) => {
                      const dayEvents = eventsByDate[cell.dateKey] || [];
                      const isSunday = parseDateKey(cell.dateKey).getDay() === 0;
                      return (
                        <div
                          key={cell.dateKey}
                          onClick={() => openNewEvent(cell.dateKey)}
                          className={`group min-h-[82px] cursor-pointer rounded-2xl border p-1.5 transition sm:min-h-[98px] sm:p-2 ${
                            cell.inMonth
                              ? isSunday
                                ? 'border-white/75 bg-[#f7eefc]/60 hover:bg-white/85'
                                : 'border-white/75 bg-white/55 hover:bg-white/85'
                              : 'border-white/40 bg-white/25 opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-num text-xs font-bold text-[var(--ink)]">
                              {cell.day}
                            </span>
                            {isSunday && cell.inMonth && (
                              <span className="hidden rounded-full bg-white/80 px-1.5 text-[9px] font-semibold text-[#8564b8] sm:inline">
                                Holiday
                              </span>
                            )}
                          </div>
                          <div className="mt-1 space-y-1">
                            {dayEvents.slice(0, 3).map((evt) => {
                              const meta = EVENT_CATEGORY_META[evt.category];
                              return (
                                <button
                                  key={evt.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditEvent(evt);
                                  }}
                                  className="block w-full truncate rounded-lg px-1.5 py-0.5 text-left text-[10px] font-semibold transition hover:opacity-85"
                                  style={{ backgroundColor: meta.bg, color: meta.text }}
                                >
                                  {evt.title}
                                </button>
                              );
                            })}
                            {dayEvents.length > 3 && (
                              <p className="px-1 text-[9.5px] font-semibold text-[var(--ink-muted)]">
                                +{dayEvents.length - 3} more
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-7">
                  {weekDates.map((dk) => {
                    const d = parseDateKey(dk);
                    const dow = d.getDay();
                    const dayEvts = eventsByDate[dk] || [];
                    const slots = state.timetable.filter((s) => s.dayOfWeek === dow);
                    return (
                      <div
                        key={dk}
                        className="flex min-h-[210px] flex-col rounded-2xl border border-white/80 bg-white/60 p-3"
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-[var(--glass-border-inner)] pb-2">
                          <div>
                            <p className="text-[10.5px] font-semibold uppercase text-[var(--ink-muted)]">
                              {DAY_SHORT[dow]}
                            </p>
                            <p className="font-num text-lg font-bold text-[var(--ink)]">{d.getDate()}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openNewEvent(dk)}
                            aria-label={`Add event on ${dk}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          {slots.map((slot) => (
                            <div
                              key={slot.id}
                              className="rounded-xl bg-[#e7f1fc]/85 px-2 py-1.5 text-[10px] font-medium text-[#2d5784]"
                            >
                              <p className="font-semibold leading-tight">{slot.title}</p>
                              <p className="mt-0.5 opacity-80">
                                {slot.category === 'holiday' ? 'All day' : `${slot.startTime}–${slot.endTime}`}
                              </p>
                            </div>
                          ))}
                          {dayEvts.map((evt) => {
                            const meta = EVENT_CATEGORY_META[evt.category];
                            return (
                              <button
                                key={evt.id}
                                type="button"
                                onClick={() => openEditEvent(evt)}
                                className="block w-full rounded-xl px-2 py-1.5 text-left text-[10px] font-semibold"
                                style={{ backgroundColor: meta.bg, color: meta.text }}
                              >
                                <p className="leading-tight">{evt.title}</p>
                                {evt.startTime && <p className="mt-0.5 opacity-80">{evt.startTime}</p>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Right Panel: Category Legend & Events List */}
          <div className="space-y-5 xl:col-span-3">
            <GlassCard className="p-5">
              <h3 className="font-display text-lg font-semibold text-[var(--ink)]">Categories</h3>
              <div className="mt-3 space-y-2">
                {(Object.keys(EVENT_CATEGORY_META) as EventCategory[]).map((cat) => {
                  const m = EVENT_CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCat(filterCat === cat ? 'all' : cat)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                        filterCat === cat ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.dot }} />
                      <span className="flex-1 text-left text-[var(--ink)]">{m.label}</span>
                      <span className="font-num text-[11px] text-[var(--ink-muted)]">
                        {state.events.filter((e) => e.category === cat).length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="font-display text-lg font-semibold text-[var(--ink)]">Saved Events</h3>
              {upcomingEvents.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 p-5 text-center">
                  <CalendarDays className="mx-auto mb-2 h-6 w-6 text-[var(--accent)] opacity-70" />
                  <p className="text-xs text-[var(--ink-muted)]">
                    No events added yet. Click any day on the 2027 calendar to add exams or deadlines.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {upcomingEvents.map((evt) => {
                    const m = EVENT_CATEGORY_META[evt.category];
                    return (
                      <div
                        key={evt.id}
                        className="rounded-2xl border border-white/75 bg-white/65 p-3 transition hover:bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span
                              className="inline-block rounded-full px-2 py-0.5 text-[9.5px] font-semibold"
                              style={{ backgroundColor: m.bg, color: m.text }}
                            >
                              {m.label}
                            </span>
                            <p className="mt-1 truncate text-xs font-semibold text-[var(--ink)]">
                              {evt.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              {formatShortDate(evt.date)}
                              {evt.startTime ? ` · ${evt.startTime}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditEvent(evt)}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-strong)]"
                            aria-label="Edit event"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      ) : (
        /* Editable College Timetable View */
        <GlassCard className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                Weekly College &amp; Routine Timetable
              </h2>
              <p className="text-xs text-[var(--ink-soft)]">
                {state.profile.degree} · Mon–Sat 9 AM–5 PM · Sunday College Holiday (fully editable)
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewSlot(1)}
              className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Slot
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
              const slots = state.timetable
                .filter((s) => s.dayOfWeek === dow)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <div
                  key={dow}
                  className="flex flex-col rounded-2xl border border-white/80 bg-white/55 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                      {DAY_NAMES[dow]}
                    </h3>
                    <button
                      type="button"
                      onClick={() => openNewSlot(dow)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[var(--accent)] shadow-sm"
                      aria-label={`Add slot on ${DAY_NAMES[dow]}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {slots.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--ink-muted)]">No blocks yet</p>
                  ) : (
                    <div className="space-y-2">
                      {slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="group rounded-xl border border-white bg-white/80 p-3 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[var(--ink)]">{slot.title}</p>
                            <div className="flex gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => openEditSlot(slot)}
                                className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                                aria-label="Edit slot"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteTimetableSlot(slot.id);
                                  pushToast('Timetable slot deleted.', 'info');
                                }}
                                className="rounded p-1 text-[var(--ink-muted)] hover:text-[#b44365]"
                                aria-label="Delete slot"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                            <Clock className="h-3 w-3 text-[var(--accent)]" />
                            {slot.category === 'holiday'
                              ? 'College Holiday'
                              : `${slot.startTime} – ${slot.endTime}`}
                          </p>
                          {slot.location && (
                            <p className="mt-0.5 text-[10.5px] text-[var(--ink-muted)]">{slot.location}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Event Add/Edit Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEventId ? 'Edit Event' : 'Add Calendar Event'}
        subtitle={evtDate ? formatLongDate(evtDate) : undefined}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Title</label>
            <input
              type="text"
              value={evtTitle}
              onChange={(e) => {
                setEvtTitle(e.target.value);
                setEvtError('');
              }}
              placeholder="e.g., Data Analytics Exam or SQL Assignment Due"
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            {evtError && <p className="mt-1 text-xs text-[#b94466]">{evtError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Date</label>
              <input
                type="date"
                value={evtDate}
                onChange={(e) => setEvtDate(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Category</label>
              <select
                value={evtCategory}
                onChange={(e) => setEvtCategory(e.target.value as EventCategory)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                {(Object.keys(EVENT_CATEGORY_META) as EventCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {EVENT_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Start Time</label>
              <input
                type="time"
                value={evtStart}
                onChange={(e) => setEvtStart(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">End Time</label>
              <input
                type="time"
                value={evtEnd}
                onChange={(e) => setEvtEnd(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Notes</label>
            <textarea
              value={evtDesc}
              onChange={(e) => setEvtDesc(e.target.value)}
              rows={3}
              placeholder="Syllabus, submission link, or preparation reminder..."
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingEventId ? (
              <button
                type="button"
                onClick={() => {
                  deleteEvent(editingEventId);
                  setEventModalOpen(false);
                  pushToast('Event deleted.', 'info');
                }}
                className="inline-flex items-center gap-1 rounded-2xl bg-[#fde7ef] px-3.5 py-2 text-xs font-semibold text-[#a53e5f]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
              >
                Cancel
              </button>
              <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
                {editingEventId ? 'Save Changes' : 'Add Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Timetable Slot Modal */}
      <Modal
        open={ttModalOpen}
        onClose={() => setTtModalOpen(false)}
        title={editingTtId ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Title</label>
            <input
              type="text"
              required
              value={ttTitle}
              onChange={(e) => setTtTitle(e.target.value)}
              placeholder="e.g., Evening SQL Study Block"
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Day</label>
              <select
                value={ttDay}
                onChange={(e) => setTtDay(Number(e.target.value))}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                {DAY_NAMES.map((dn, idx) => (
                  <option key={dn} value={idx}>
                    {dn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Category</label>
              <select
                value={ttCat}
                onChange={(e) => setTtCat(e.target.value as TimetableSlot['category'])}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                <option value="college">College</option>
                <option value="study">Study</option>
                <option value="work">Work / Internship</option>
                <option value="wellness">Wellness</option>
                <option value="holiday">Holiday</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Start</label>
              <input
                type="time"
                value={ttStart}
                onChange={(e) => setTtStart(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">End</label>
              <input
                type="time"
                value={ttEnd}
                onChange={(e) => setTtEnd(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Location / Note</label>
            <input
              type="text"
              value={ttLocation}
              onChange={(e) => setTtLocation(e.target.value)}
              placeholder="Campus, Home, Library..."
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTtModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
              Save Slot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
