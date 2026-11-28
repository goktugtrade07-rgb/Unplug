import type { AppData } from '@/types/app';
import { dateKey, formatDuration, shiftDateKey } from '@/lib/dates';

export function planTasks(week: number): { id: string; title: string }[] {
  const tasksByWeek: Record<number, string[]> = {
    1: [
      'Keep the first 15 minutes after waking phone-free',
      'Leave your phone away during one meal',
      'Replace one scrolling break with a short walk',
    ],
    2: [
      'Take one 30-minute phone-free window',
      'Keep one meal completely screen-free',
      'Leave your phone out of reach for an hour',
    ],
    3: [
      'Complete one focused work or study session',
      'Finish a second focus session today',
      'Choose a clear time to stop scrolling tonight',
    ],
    4: [
      'Choose one screen-time boundary to keep',
      'Review your usage and notice one pattern',
      'Plan three phone-free moments for this week',
    ],
  };
  return (tasksByWeek[Math.max(1, Math.min(4, week))] ?? tasksByWeek[1]).map(
    (title, index) => ({ id: `week-${week}-task-${index + 1}`, title }),
  );
}

export function currentPlanWeek(createdAt: number, now = Date.now()): number {
  const elapsedDays = Math.max(0, Math.floor((now - createdAt) / 86_400_000));
  return Math.min(4, Math.floor(elapsedDays / 7) + 1);
}

export function dailyInsight(
  data: AppData,
  todayMinutes: number,
  todayKey: string = dateKey(),
): string {
  const profile = data.profile;
  if (!profile) return 'A small change today can make more room for what matters.';
  const days = new Set(
    Array.from({ length: 7 }, (_, index) => shiftDateKey(todayKey, index - 6)),
  );
  const weeklyEntries = data.entries.filter((entry) => days.has(entry.date));
  const loggedDates = new Set(weeklyEntries.map((entry) => entry.date));
  const weeklyTotal =
    weeklyEntries.reduce(
      (sum, entry) => sum + (entry.durationSeconds ?? entry.minutes * 60),
      0,
    ) / 60;
  const weeklyAverage = loggedDates.size
    ? Math.round(weeklyTotal / loggedDates.size)
    : null;
  const sessionsToday = data.focusSessions.filter(
    (session) => session.date === todayKey,
  ).length;

  if (todayMinutes > profile.goalMinutes) {
    return `You’re ${formatDuration(todayMinutes - profile.goalMinutes)} over today’s limit. A short phone-free break can reset the rest of your day.`;
  }
  if (sessionsToday > 0) {
    return `You’ve completed ${sessionsToday} focus ${sessionsToday === 1 ? 'session' : 'sessions'} today. Keep that momentum by giving your next break a purpose.`;
  }
  if (weeklyAverage !== null && weeklyAverage < profile.typicalMinutes) {
    return `Your logged days are averaging ${formatDuration(profile.typicalMinutes - weeklyAverage)} below your usual day. That progress is yours to keep.`;
  }
  return 'You don’t need a perfect day. One intentional choice is a good place to start.';
}

export function thresholdMessage(
  threshold: number,
  tone: 'gentle' | 'balanced' | 'strict',
  alternatives: string[],
): string {
  const activity = alternatives.length
    ? alternatives[Math.floor(threshold / 15) % alternatives.length].toLowerCase()
    : 'a short walk';
  const duration = formatDuration(threshold);
  if (tone === 'gentle') {
    return `${duration} on your phone so far. If it feels right, take a moment for ${activity}.`;
  }
  if (tone === 'strict') {
    return `${duration} is enough for now. Put your phone down and use the next few minutes for ${activity}.`;
  }
  return `${duration} of phone time. Consider a short reset: ${activity} is a good next step.`;
}
