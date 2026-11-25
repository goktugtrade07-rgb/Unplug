import type { AppData } from '@/types/app';
import { dateKey, formatDuration, lastSevenDays } from '@/lib/dates';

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
  now = Date.now(),
): string {
  const profile = data.profile;
  if (!profile) return 'A small change today can make more room for what matters.';
  const days = new Set(lastSevenDays(now));
  const weeklyEntries = data.entries.filter((entry) => days.has(entry.date));
  const loggedDates = new Set(weeklyEntries.map((entry) => entry.date));
  const weeklyTotal = weeklyEntries.reduce((sum, entry) => sum + entry.minutes, 0);
  const weeklyAverage = loggedDates.size
    ? Math.round(weeklyTotal / loggedDates.size)
    : null;
  const sessionsToday = data.focusSessions.filter(
    (session) => session.date === dateKey(new Date(now)),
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

export function coachReply(input: string, data: AppData, todayMinutes: number): string {
  const profile = data.profile;
  const text = input.toLowerCase();
  if (!profile) return 'Start with one small phone-free moment. You can build from there.';

  const sessionsToday = data.focusSessions.filter(
    (session) => session.date === dateKey(),
  ).length;
  const weeklyDates = new Set(lastSevenDays());
  const weeklyEntries = data.entries.filter((entry) => weeklyDates.has(entry.date));
  const weeklyTotal = weeklyEntries.reduce((sum, entry) => sum + entry.minutes, 0);
  const loggedDates = new Set(weeklyEntries.map((entry) => entry.date)).size;
  const weeklyAverage = loggedDates ? Math.round(weeklyTotal / loggedDates) : null;
  const favoriteAlternative = profile.alternatives[0] ?? 'a short walk';
  const mainDistraction = profile.distractions[0] ?? 'your usual scrolling triggers';

  if (text.includes('focus') || text.includes('study') || text.includes('work')) {
    return sessionsToday
      ? `You’ve already finished ${sessionsToday} focus ${sessionsToday === 1 ? 'session' : 'sessions'} today. Try one more ${data.timer.durationSeconds / 60}-minute block, then take a real break away from your phone.`
      : `Try one ${data.timer.durationSeconds / 60}-minute session with your phone out of reach. Start with the task you can finish in that time.`;
  }
  if (text.includes('trigger') || text.includes('distract') || text.includes('scroll')) {
    return `You named ${mainDistraction} as a distraction. Notice what happens just before you reach for it, then try replacing that moment with ${favoriteAlternative.toLowerCase()}.`;
  }
  if (text.includes('week') || text.includes('pattern') || text.includes('progress')) {
    return weeklyAverage === null
      ? 'Add a few days of screen-time entries and I can help you spot a weekly pattern. Your entries stay on this device.'
      : `Across ${loggedDates} logged ${loggedDates === 1 ? 'day' : 'days'}, you’re averaging ${formatDuration(weeklyAverage)}. Your usual day is ${formatDuration(profile.typicalMinutes)}. Keep logging to make the comparison more useful.`;
  }
  if (text.includes('goal') || text.includes('limit') || text.includes('time')) {
    const remaining = Math.max(0, profile.goalMinutes - todayMinutes);
    return todayMinutes > profile.goalMinutes
      ? `Today is ${formatDuration(todayMinutes - profile.goalMinutes)} above your ${formatDuration(profile.goalMinutes)} goal. No need to make up for it—choose one phone-free moment next.`
      : `You have about ${formatDuration(remaining)} left before your daily limit. Your reason—${profile.motivation}—can help you decide what deserves the next few minutes.`;
  }
  return `You said your main motivation is ${profile.motivation}. What is one small choice today that supports it? You could start with ${favoriteAlternative.toLowerCase()}.`;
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
