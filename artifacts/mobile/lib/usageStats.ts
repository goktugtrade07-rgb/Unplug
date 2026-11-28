import { Platform } from 'react-native';
import type { AutoUsageDay } from '@/types/app';

interface UsageStat {
  packageName: string;
  totalTimeMs: number;
  lastTimeUsed: number;
}

interface UsageStatsNative {
  isUsageAccessGranted(): boolean;
  openUsageAccessSettings(): void;
  getUsageStatsAsync(startMs: number, endMs: number): Promise<UsageStat[]>;
}

let cachedNative: UsageStatsNative | null | undefined;

function getNative(): UsageStatsNative | null {
  if (Platform.OS !== 'android') return null;
  if (cachedNative !== undefined) return cachedNative;
  try {
    // Local Expo module is only present in a development/production native build.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const loaded = require('../modules/unplug-usage-stats');
    cachedNative = (loaded.default ?? loaded) as UsageStatsNative;
  } catch {
    cachedNative = null;
  }
  return cachedNative;
}

export function isAutoUsageSupported(): boolean {
  return Platform.OS === 'android' && getNative() !== null;
}

export async function checkUsageAccess(): Promise<boolean> {
  try {
    return getNative()?.isUsageAccessGranted() ?? false;
  } catch {
    return false;
  }
}

export function openUsageAccessSettings(): void {
  try {
    getNative()?.openUsageAccessSettings();
  } catch {
    // Permission screen is unavailable; manual logging remains available.
  }
}

export function dayRange(date: string): { startMs: number; endMs: number } {
  const [year, month, day] = date.split('-').map(Number);
  const startMs = new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
  const endMs = new Date(year, month - 1, day + 1, 0, 0, 0, 0).getTime();
  return { startMs, endMs };
}

export async function fetchDayUsage(date: string): Promise<AutoUsageDay | null> {
  const native = getNative();
  if (!native) return null;
  const { startMs, endMs } = dayRange(date);
  try {
    const stats = await native.getUsageStatsAsync(startMs, endMs);
    const apps: Record<string, number> = {};
    let totalMinutes = 0;
    for (const stat of stats ?? []) {
      const minutes = Math.round((stat.totalTimeMs ?? 0) / 60_000);
      if (!stat.packageName || minutes <= 0) continue;
      apps[stat.packageName] = (apps[stat.packageName] ?? 0) + minutes;
      totalMinutes += minutes;
    }
    return { date, totalMinutes, apps, updatedAt: Date.now() };
  } catch {
    return null;
  }
}
