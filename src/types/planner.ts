export type PageId =
  | 'today'
  | 'calendar'
  | 'health'
  | 'goals'
  | 'finances'
  | 'content'
  | 'vision'
  | 'dots'
  | 'analytics'
  | 'achievements'
  | 'reset'
  | 'settings';

export type ThemeId = 'blossom' | 'lavender-mist' | 'mint-horizon' | 'peach-dawn';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type MoodId = 'happy' | 'calm' | 'neutral' | 'sad' | 'stressed';

export type GoalCategory =
  | 'Education'
  | 'Career'
  | 'Finance'
  | 'Health'
  | 'Personal Development';

export type EventCategory = 'college' | 'exam' | 'assignment' | 'personal' | 'reminder' | 'career';

export type ContentPlatform =
  | 'LinkedIn'
  | 'Instagram'
  | 'Portfolio'
  | 'Project'
  | 'Personal Branding';

export type ContentStatus = 'draft' | 'scheduled' | 'published';

export type VisionCategory =
  | 'Education'
  | 'Career'
  | 'Finance'
  | 'Wellness'
  | 'Lifestyle'
  | 'Affirmation';

export interface Profile {
  name: string;
  tagline: string;
  degree: string;
  avatarDataUrl: string | null;
  targetYear: number;
  monthlyIncomeTargetMin: number;
  monthlyIncomeTargetMax: number;
}

export interface TodoTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  notes?: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  completed: boolean;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: string;
  color: string;
  icon: string;
  targetDaysPerWeek: number;
  createdAt: string;
}

export interface DailyEntry {
  date: string; // YYYY-MM-DD
  mood: MoodId | null;
  journal: string;
  waterGlasses: number; // 0..8+
  sleepHours: number; // 0..24
  exerciseMinutes: number;
  exerciseType: string;
  steps: number;
  wellnessNote: string;
  completedHabitIds: string[];
  focusMinutes: number;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  title: string;
  location?: string;
  category: 'college' | 'study' | 'work' | 'wellness' | 'holiday';
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  title: string;
  description?: string;
  category: EventCategory;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  targetDate: string; // YYYY-MM-DD
  progress: number; // 0..100
  milestones: GoalMilestone[];
  color: string;
  createdAt: string;
}

export type TransactionType = 'income' | 'expense' | 'savings';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amount: number; // INR
  note: string;
  createdAt: string;
}

export interface BudgetSettings {
  monthlyBudget: number;
  savingsGoal: number;
  categoryBudgets: Record<string, number>;
  incomeTargetMin: number;
  incomeTargetMax: number;
}

export interface ContentPost {
  id: string;
  title: string;
  platform: ContentPlatform;
  status: ContentStatus;
  publishDate: string; // YYYY-MM-DD
  caption: string;
  idea: string;
  tags: string[];
  createdAt: string;
}

export interface VisionItem {
  id: string;
  type: 'image' | 'quote' | 'note';
  title: string;
  content: string; // data URL for image, text for quote/note
  category: VisionCategory;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  color: string;
  createdAt: string;
}

export interface MonthlyReset {
  month: number; // 1..12
  year: number; // 2027
  goalsAchieved: string;
  wins: string;
  challenges: string;
  lessonsLearned: string;
  unfinishedTasks: string;
  nextMonthPriorities: string;
  updatedAt: string | null;
}

export interface NotificationSettings {
  dailyReminder: boolean;
  dailyReminderTime: string;
  hydrationReminder: boolean;
  sleepReminder: boolean;
  weeklyResetReminder: boolean;
  celebrateConfetti: boolean;
}

export interface XpEvent {
  key: string; // unique idempotency key preventing duplicate XP awards
  amount: number;
  label: string;
  timestamp: string;
}

export interface PlannerState {
  schemaVersion: number;
  updatedAt: string;
  profile: Profile;
  theme: ThemeId;
  notifications: NotificationSettings;
  tasks: TodoTask[];
  habits: Habit[];
  dailyEntries: Record<string, DailyEntry>; // keyed by YYYY-MM-DD
  timetable: TimetableSlot[];
  events: CalendarEvent[];
  goals: Goal[];
  transactions: Transaction[];
  budget: BudgetSettings;
  contentPosts: ContentPost[];
  visionItems: VisionItem[];
  monthlyResets: Record<string, MonthlyReset>; // keyed by "2027-01" .. "2027-12"
  pointsBonus: number;
  // v2 Gamification persistence (strictly deduplicated)
  xpLedger: Record<string, XpEvent>;
  unlockedAchievements: Record<string, string>; // achievementId -> ISO date unlocked
  lastCelebratedLevel: number;
}

export const MOOD_META: Record<
  MoodId,
  { label: string; emoji: string; color: string; bg: string; dotColor: string; score: number }
> = {
  happy: {
    label: 'Happy',
    emoji: '☀️',
    color: '#9c6e18',
    bg: '#fff3c4',
    dotColor: '#f7d86c',
    score: 5,
  },
  calm: {
    label: 'Calm',
    emoji: '🌿',
    color: '#256b5a',
    bg: '#dcf5ea',
    dotColor: '#8ad8bd',
    score: 4,
  },
  neutral: {
    label: 'Neutral',
    emoji: '☁️',
    color: '#345e85',
    bg: '#dfeeff',
    dotColor: '#9ec5f2',
    score: 3,
  },
  sad: {
    label: 'Sad',
    emoji: '🌧️',
    color: '#5a4487',
    bg: '#ece3fc',
    dotColor: '#c3adeb',
    score: 2,
  },
  stressed: {
    label: 'Stressed',
    emoji: '🌸',
    color: '#8e3d56',
    bg: '#fde2ea',
    dotColor: '#f2a4bc',
    score: 1,
  },
};

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { label: string; dot: string; bg: string; text: string }
> = {
  college: { label: 'College', dot: '#7eaee6', bg: '#e6f1fe', text: '#2e5887' },
  exam: { label: 'Exam', dot: '#ea85a2', bg: '#fde6ee', text: '#8f3050' },
  assignment: { label: 'Assignment', dot: '#f0b27a', bg: '#ffefe0', text: '#8a5020' },
  personal: { label: 'Personal', dot: '#b293e6', bg: '#f1eafe', text: '#573a8a' },
  reminder: { label: 'Reminder', dot: '#74c8ac', bg: '#e2f7f0', text: '#246652' },
  career: { label: 'Career', dot: '#e9c46a', bg: '#fef5d9', text: '#7d6116' },
};
