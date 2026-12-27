export const PLANNER_YEAR = 2027;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function getMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getGreeting(hour = new Date().getHours()): string {
  if (hour < 5) return 'Quiet night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Soft night';
}

export function formatLongDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDayMonth(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatINR(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function getAllDatesInYear(year: number): string[] {
  const dates: string[] = [];
  const start = new Date(year, 0, 1);
  while (start.getFullYear() === year) {
    dates.push(toDateKey(start));
    start.setDate(start.getDate() + 1);
  }
  return dates;
}

export function getMonthCalendarCells(year: number, monthIndex0: number): { dateKey: string; inMonth: boolean; day: number }[] {
  const first = new Date(year, monthIndex0, 1);
  const startWeekday = first.getDay(); // 0=Sun
  const daysInMonth = getDaysInMonth(year, monthIndex0);
  const prevDays = getDaysInMonth(year, monthIndex0 - 1);

  const cells: { dateKey: string; inMonth: boolean; day: number }[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevDays - i;
    const prevDate = new Date(year, monthIndex0 - 1, d);
    cells.push({ dateKey: toDateKey(prevDate), inMonth: false, day: d });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const cur = new Date(year, monthIndex0, d);
    cells.push({ dateKey: toDateKey(cur), inMonth: true, day: d });
  }

  const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let d = 1; d <= remaining; d++) {
    const next = new Date(year, monthIndex0 + 1, d);
    cells.push({ dateKey: toDateKey(next), inMonth: false, day: d });
  }

  return cells;
}

export function getWeekDates(anchorKey: string): string[] {
  const anchor = parseDateKey(anchorKey);
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - anchor.getDay()); // Sunday start
  const week: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    week.push(toDateKey(d));
  }
  return week;
}

export function getLastNDates(endKey: string, count: number): string[] {
  const end = parseDateKey(endKey);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    out.push(toDateKey(d));
  }
  return out;
}

export function computeHabitStreak(
  habitId: string,
  dailyEntries: Record<string, { completedHabitIds: string[] }>,
  fromDateKey = getTodayKey()
): number {
  let streak = 0;
  const cursor = parseDateKey(fromDateKey);
  // Allow checking backwards from yesterday if today isn't marked yet,
  // but never count a day unless that exact habitId is present in completedHabitIds.
  const todayDone = Boolean(dailyEntries[fromDateKey]?.completedHabitIds?.includes(habitId));
  if (!todayDone) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 400; i++) {
    const k = toDateKey(cursor);
    if (dailyEntries[k]?.completedHabitIds?.includes(habitId)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeLongestHabitStreak(
  habitId: string,
  dailyEntries: Record<string, { completedHabitIds: string[] }>
): number {
  const completedDates = Object.entries(dailyEntries)
    .filter(([, entry]) => entry?.completedHabitIds?.includes(habitId))
    .map(([dk]) => dk)
    .sort();

  if (completedDates.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < completedDates.length; i++) {
    const prev = parseDateKey(completedDates[i - 1]);
    const curr = parseDateKey(completedDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

export function computeWeeklyHabitRate(
  habitId: string,
  dailyEntries: Record<string, { completedHabitIds: string[] }>,
  endDateKey = getTodayKey()
): { completed: number; total: number; pct: number } {
  const last7 = getLastNDates(endDateKey, 7);
  const completed = last7.filter((dk) =>
    dailyEntries[dk]?.completedHabitIds?.includes(habitId)
  ).length;
  return { completed, total: 7, pct: Math.round((completed / 7) * 100) };
}

export function computeMonthlyHabitRate(
  habitId: string,
  dailyEntries: Record<string, { completedHabitIds: string[] }>,
  year: number,
  month1to12: number
): { completed: number; total: number; pct: number } {
  const total = getDaysInMonth(year, month1to12 - 1);
  const prefix = getMonthKey(year, month1to12);
  let completed = 0;
  for (let d = 1; d <= total; d++) {
    const dk = `${prefix}-${String(d).padStart(2, '0')}`;
    if (dailyEntries[dk]?.completedHabitIds?.includes(habitId)) completed++;
  }
  return { completed, total, pct: total > 0 ? Math.round((completed / total) * 100) : 0 };
}

export function computeJournalStats(
  dailyEntries: Record<string, { journal?: string }>,
  fromDateKey = getTodayKey()
): { totalDays: number; currentStreak: number; longestStreak: number } {
  const dates = Object.entries(dailyEntries)
    .filter(([, e]) => (e?.journal || '').trim().length >= 10)
    .map(([dk]) => dk)
    .sort();

  const totalDays = dates.length;
  if (totalDays === 0) return { totalDays: 0, currentStreak: 0, longestStreak: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = parseDateKey(dates[i - 1]);
    const curr = parseDateKey(dates[i]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 1) {
      run++;
      if (run > longest) longest = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  let current = 0;
  const cursor = parseDateKey(fromDateKey);
  const hasToday = (dailyEntries[fromDateKey]?.journal || '').trim().length >= 10;
  if (!hasToday) cursor.setDate(cursor.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    const dk = toDateKey(cursor);
    if ((dailyEntries[dk]?.journal || '').trim().length >= 10) {
      current++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { totalDays, currentStreak: current, longestStreak: longest };
}

export function getTimeOfDayPeriod(hour = new Date().getHours()): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
