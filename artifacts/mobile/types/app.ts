export type NotificationTone = 'gentle' | 'balanced' | 'strict';
export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export interface Profile {
  typicalMinutes: number;
  goalMinutes: number;
  distractions: string[];
  alternatives: string[];
  motivation: string;
  focusGoal: number;
  createdAt: number;
}

export interface UsageEntry {
  id: string;
  date: string;
  minutes: number;
  category: string;
  createdAt: number;
  durationSeconds?: number;
}

export interface TrackingSession {
  startedAt: number;
  category: string;
}

export interface FocusSession {
  id: string;
  date: string;
  durationMinutes: number;
  durationSeconds?: number;
  completedAt: number;
}

export interface CoachMessage {
  id: string;
  role: 'coach' | 'you';
  text: string;
  createdAt: number;
}

export interface CoachNotification {
  id: string;
  threshold: number;
  message: string;
  createdAt: number;
  date: string;
}

export interface AutoUsageDay {
  date: string;
  totalMinutes: number;
  apps: Record<string, number>;
  updatedAt: number;
}

export interface NotificationSettings {
  enabled: boolean;
  frequencyMinutes: number;
  tone: NotificationTone;
  quietStart: string;
  quietEnd: string;
}

export interface FocusTimer {
  mode: TimerMode;
  durationSeconds: number;
  remainingSeconds: number;
  endAt: number | null;
}

export interface AppData {
  profile: Profile | null;
  entries: UsageEntry[];
  tracking: TrackingSession | null;
  focusSessions: FocusSession[];
  completedTasks: Record<string, string[]>;
  messages: CoachMessage[];
  notifications: CoachNotification[];
  seenThresholds: Record<string, number[]>;
  notificationSettings: NotificationSettings;
  focusDurationSeconds: number;
  timer: FocusTimer;
  autoUsageEnabled: boolean;
  autoUsage: Record<string, AutoUsageDay>;
}

export const USAGE_CATEGORIES = [
  'Social',
  'Video',
  'Games',
  'Messaging',
  'News',
  'Other',
] as const;

export type UsageCategory = (typeof USAGE_CATEGORIES)[number];

export const DISTRACTION_OPTIONS = [
  'Social media',
  'Short videos',
  'Games',
  'News',
  'Messages',
  'Late-night scrolling',
];

export const ALTERNATIVE_OPTIONS = [
  'Reading',
  'Walking',
  'Learning',
  'Friends',
  'Creative time',
  'Rest',
];
