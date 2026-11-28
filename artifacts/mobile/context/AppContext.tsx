import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import { readCoachReply } from '@/lib/coachApi';
import { thresholdMessage } from '@/lib/coach';
import { dateKey, lastSevenDays, shiftDateKey } from '@/lib/dates';
import {
  checkUsageAccess,
  fetchDayUsage,
  isAutoUsageSupported,
  openUsageAccessSettings,
} from '@/lib/usageStats';
import type {
  AppData,
  AutoUsageDay,
  CoachNotification,
  FocusSession,
  NotificationSettings,
  Profile,
  UsageEntry,
} from '@/types/app';

const STORAGE_KEY = 'unplug:data:v1';
const initialData: AppData = {
  profile: null,
  entries: [],
  tracking: null,
  focusSessions: [],
  completedTasks: {},
  messages: [],
  notifications: [],
  seenThresholds: {},
  notificationSettings: {
    enabled: false,
    frequencyMinutes: 30,
    tone: 'balanced',
    quietStart: '22:00',
    quietEnd: '08:00',
  },
  focusDurationSeconds: 25 * 60,
  timer: {
    mode: 'focus',
    durationSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    endAt: null,
  },
  autoUsageEnabled: false,
  autoUsage: {},
};

interface WeekDay {
  date: string;
  minutes: number;
}

interface AppContextValue {
  data: AppData;
  ready: boolean;
  storageError: string | null;
  notificationWarning: string | null;
  notificationPermission: string;
  permissionCanAskAgain: boolean | null;
  todayKey: string;
  todayMinutes: number;
  yesterdayMinutes: number;
  weeklyAverageMinutes: number | null;
  weeklyData: WeekDay[];
  timeSavedMinutes: number;
  sessionsToday: number;
  usageSource: 'auto' | 'manual';
  autoUsageSupported: boolean;
  usageAccessGranted: boolean;
  setAutoUsageEnabled: (enabled: boolean) => void;
  refreshAutoUsage: () => Promise<void>;
  refreshUsageAccess: () => Promise<boolean>;
  openUsageAccessSettings: () => void;
  toast: CoachNotification | null;
  completeOnboarding: (profile: Profile) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  addUsage: (
    date: string,
    minutes: number,
    category: string,
    durationSeconds?: number,
  ) => void;
  updateUsage: (
    id: string,
    patch: Pick<UsageEntry, 'minutes' | 'category' | 'durationSeconds'>,
  ) => void;
  deleteUsage: (id: string) => void;
  startTracking: (category: string) => void;
  stopTracking: () => void;
  completeTask: (taskId: string) => void;
  isTaskComplete: (taskId: string) => boolean;
  sendCoachMessage: (message: string) => void;
  coachLoading: boolean;
  clearToast: () => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  requestNotifications: () => Promise<string>;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  setFocusDuration: (minutes: number) => void;
  setFocusDurationSeconds: (totalSeconds: number) => void;
  setBreakMode: (mode: 'shortBreak' | 'longBreak') => void;
}

const contextGlobal = globalThis as typeof globalThis & {
  __UNPLUG_APP_CONTEXT__?: React.Context<AppContextValue | null>;
};
const AppContext =
  contextGlobal.__UNPLUG_APP_CONTEXT__ ??
  (contextGlobal.__UNPLUG_APP_CONTEXT__ = createContext<AppContextValue | null>(
    null,
  ));

interface TimerContextValue {
  now: number;
  timerSecondsLeft: number;
  trackingSeconds: number;
}

const timerContextGlobal = globalThis as typeof globalThis & {
  __UNPLUG_TIMER_CONTEXT__?: React.Context<TimerContextValue | null>;
};
const TimerContext =
  timerContextGlobal.__UNPLUG_TIMER_CONTEXT__ ??
  (timerContextGlobal.__UNPLUG_TIMER_CONTEXT__ =
    createContext<TimerContextValue | null>(null));

function sumForDate(entries: UsageEntry[], targetDate: string): number {
  const totalSeconds = entries
    .filter((entry) => entry.date === targetDate)
    .reduce(
      (sum, entry) =>
        sum + (entry.durationSeconds ?? entry.minutes * 60),
      0,
    );
  return totalSeconds / 60;
}

function makeId(prefix: string, now: number): string {
  return `${prefix}-${now}-${Math.random().toString(36).slice(2, 8)}`;
}

const THRESHOLD_RETENTION_DAYS = 30;

function pruneSeenThresholds(
  seen: Record<string, number[]>,
  todayKey: string,
): Record<string, number[]> {
  const cutoff = shiftDateKey(todayKey, -(THRESHOLD_RETENTION_DAYS - 1));
  const next: Record<string, number[]> = {};
  for (const [key, values] of Object.entries(seen)) {
    if (key >= cutoff) next[key] = values;
  }
  return next;
}

export function AppProvider({ children }: PropsWithChildren) {
  const [data, setData] = useState<AppData>(initialData);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [notificationWarning, setNotificationWarning] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState('unknown');
  const [permissionCanAskAgain, setPermissionCanAskAgain] = useState<boolean | null>(null);
  const [nativeNotificationsAllowed, setNativeNotificationsAllowed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState<CoachNotification | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const handledTimerEnd = useRef<number | null>(null);
  const coachRequestRef = useRef<AbortController | null>(null);
  const coachRequestIdRef = useRef(0);
  const [usageAccessGranted, setUsageAccessGranted] = useState(false);
  const autoUsageSupported = useMemo(() => isAutoUsageSupported(), []);
  const autoEnabledRef = useRef(data.autoUsageEnabled);
  autoEnabledRef.current = data.autoUsageEnabled;
  const usageGrantedRef = useRef(usageAccessGranted);
  usageGrantedRef.current = usageAccessGranted;

  useEffect(() => {
    return () => {
      coachRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        if (raw) {
          const saved = JSON.parse(raw) as Partial<AppData>;
          setData({
            ...initialData,
            ...saved,
            notificationSettings: {
              ...initialData.notificationSettings,
              ...saved.notificationSettings,
            },
            timer: { ...initialData.timer, ...saved.timer },
          });
        }
        setReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        setStorageError('Your saved data could not be read from this device.');
        setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {
        setStorageError('Changes could not be saved on this device.');
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [data, ready]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('unplug-reminders', {
        name: 'UNPLUG reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      }).catch(() => {
        setNotificationWarning('Device notification settings are unavailable.');
      });
    }
    Notifications.getPermissionsAsync()
      .then((response) => {
        setNotificationPermission(response.status);
        setPermissionCanAskAgain(response.canAskAgain);
        setNativeNotificationsAllowed(response.granted);
      })
      .catch(() => {
        setNotificationPermission('unavailable');
        setNotificationWarning('Device notification permission could not be checked.');
      });
  }, []);

  useEffect(() => {
    // Tick every second only when a timer or tracking session is active.
    // Otherwise tick every 60 seconds to reduce unnecessary re-renders.
    const needsFastTick = data.timer.endAt !== null || data.tracking !== null;
    const interval = setInterval(
      () => setNow(Date.now()),
      needsFastTick ? 1000 : 60_000,
    );
    return () => clearInterval(interval);
  }, [data.timer.endAt, data.tracking]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => subscription.remove();
  }, []);

  const todayKey = dateKey(new Date(now));
  const nowDate = new Date(now);
  const notificationMinute = nowDate.getHours() * 60 + nowDate.getMinutes();
  const quietHours = useMemo(() => {
    const settings = data.notificationSettings;
    const [startHour, startMinute] = settings.quietStart.split(':').map(Number);
    const [endHour, endMinute] = settings.quietEnd.split(':').map(Number);
    const isValidTime = (hour: number, minute: number) =>
      Number.isInteger(hour) &&
      Number.isInteger(minute) &&
      hour >= 0 &&
      hour <= 23 &&
      minute >= 0 &&
      minute <= 59;
    return {
      startValid: isValidTime(startHour, startMinute),
      endValid: isValidTime(endHour, endMinute),
      start: startHour * 60 + startMinute,
      end: endHour * 60 + endMinute,
    };
  }, [data.notificationSettings.quietStart, data.notificationSettings.quietEnd]);
  const yesterdayDate = useMemo(
    () => dateKey(new Date(now - 86_400_000)),
    // Recompute only when todayKey changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayKey],
  );
  const trackingSeconds = data.tracking
    ? Math.max(0, Math.floor((now - data.tracking.startedAt) / 1000))
    : 0;
  const trackingMinutes = Math.floor(trackingSeconds / 60);

  const todayEntriesMinutes = useMemo(
    () => sumForDate(data.entries, todayKey),
    [data.entries, todayKey],
  );
  const autoToday = data.autoUsage[todayKey];
  const usageSource: 'auto' | 'manual' = autoToday ? 'auto' : 'manual';
  const todayMinutes = autoToday
    ? autoToday.totalMinutes
    : todayEntriesMinutes + trackingMinutes;

  const yesterdayMinutes = useMemo(
    () =>
      data.autoUsage[yesterdayDate]?.totalMinutes ??
      sumForDate(data.entries, yesterdayDate),
    [data.entries, data.autoUsage, yesterdayDate],
  );

  const weekKeys = useMemo(
    () => lastSevenDays(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayKey],
  );

  const weeklyBaseData = useMemo(
    () =>
      weekKeys.map((date) => ({
        date,
        minutes:
          data.autoUsage[date]?.totalMinutes ?? sumForDate(data.entries, date),
        hasEntry:
          Boolean(data.autoUsage[date]) ||
          data.entries.some((entry) => entry.date === date),
      })),
    [data.entries, data.autoUsage, weekKeys],
  );

  const weeklyData = useMemo(
    () =>
      weeklyBaseData.map((day) => ({
        date: day.date,
        minutes:
          day.minutes +
          (day.date === todayKey && !data.autoUsage[todayKey]
            ? trackingMinutes
            : 0),
      })),
    [weeklyBaseData, todayKey, trackingMinutes, data.autoUsage],
  );

  const weeklyAverageMinutes = useMemo(() => {
    const loggedDays = weeklyData.filter(
      (day, idx) => day.minutes > 0 || weeklyBaseData[idx]?.hasEntry,
    );
    return loggedDays.length
      ? Math.round(
          loggedDays.reduce((sum, day) => sum + day.minutes, 0) /
            loggedDays.length,
        )
      : null;
  }, [weeklyData, weeklyBaseData]);

  const sessionsToday = useMemo(
    () =>
      data.focusSessions.filter((session) => session.date === todayKey).length,
    [data.focusSessions, todayKey],
  );

  const timeSavedMinutes = data.profile
    ? Math.max(0, data.profile.typicalMinutes - todayMinutes)
    : 0;
  const timerSecondsLeft = data.timer.endAt
    ? Math.max(0, Math.ceil((data.timer.endAt - now) / 1000))
    : data.timer.remainingSeconds;
  const timerValue = useMemo<TimerContextValue>(
    () => ({ now, timerSecondsLeft, trackingSeconds }),
    [now, timerSecondsLeft, trackingSeconds],
  );

  useEffect(() => {
    if (!ready || !data.profile || !data.notificationSettings.enabled) return;
    const frequency = Math.max(5, data.notificationSettings.frequencyMinutes);
    const threshold = Math.floor(todayMinutes / frequency) * frequency;
    if (threshold < frequency) return;
    const seen = data.seenThresholds[todayKey] ?? [];
    if (seen.includes(threshold)) return;

    const settings = data.notificationSettings;
    const { startValid, endValid, start, end } = quietHours;
    const quiet =
      startValid &&
      endValid &&
      start !== end &&
      (start < end
        ? notificationMinute >= start && notificationMinute < end
        : notificationMinute >= start || notificationMinute < end);
    if (quiet) {
      setData((current) => ({
        ...current,
        seenThresholds: {
          ...pruneSeenThresholds(current.seenThresholds, todayKey),
          [todayKey]: [...(current.seenThresholds[todayKey] ?? []), threshold],
        },
      }));
      return;
    }

    const message = thresholdMessage(
      threshold,
      settings.tone,
      data.profile.alternatives,
    );
    const notifiedAt = Date.now();
    const notification: CoachNotification = {
      id: makeId('nudge', notifiedAt),
      threshold,
      message,
      createdAt: notifiedAt,
      date: todayKey,
    };
    setData((current) => ({
      ...current,
      notifications: [notification, ...current.notifications].slice(0, 40),
      seenThresholds: {
        ...pruneSeenThresholds(current.seenThresholds, todayKey),
        [todayKey]: [...(current.seenThresholds[todayKey] ?? []), threshold],
      },
    }));
    setToast(notification);
    if (
      Platform.OS === 'web' &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      new Notification('UNPLUG', { body: message });
    } else if (Platform.OS !== 'web' && nativeNotificationsAllowed) {
      Notifications.scheduleNotificationAsync({
        content: {
          title: 'UNPLUG',
          body: message,
          data: { threshold },
          sound: false,
        },
        trigger:
          Platform.OS === 'android'
            ? { channelId: 'unplug-reminders' }
            : null,
      }).catch(() => {
        setNotificationWarning(
          'A device alert could not be shown. The in-app reminder is still available.',
        );
      });
    }
  }, [
    data.notificationSettings,
    data.profile,
    data.seenThresholds,
    nativeNotificationsAllowed,
    notificationMinute,
    quietHours,
    ready,
    todayKey,
    todayMinutes,
  ]);

  useEffect(() => {
    const endAt = data.timer.endAt;
    if (!endAt || now < endAt || handledTimerEnd.current === endAt) return;
    handledTimerEnd.current = endAt;
    const finishedMode = data.timer.mode;
    if (finishedMode === 'focus') {
      const session: FocusSession = {
        id: makeId('focus', now),
        date: todayKey,
        durationMinutes: Math.floor(data.timer.durationSeconds / 60),
        durationSeconds: data.timer.durationSeconds,
        completedAt: now,
      };
      setData((current) => ({
        ...current,
        focusSessions: [session, ...current.focusSessions].slice(0, 300),
        timer: {
          mode: 'shortBreak',
          durationSeconds: 5 * 60,
          remainingSeconds: 5 * 60,
          endAt: null,
        },
      }));
      setToast({
        id: makeId('complete', now),
        threshold: 0,
        message: 'Focus session complete. Take a few minutes away from your phone.',
        createdAt: now,
        date: todayKey,
      });
    } else {
      setData((current) => ({
        ...current,
        timer: {
          mode: 'focus',
          durationSeconds: current.focusDurationSeconds,
          remainingSeconds: current.focusDurationSeconds,
          endAt: null,
        },
      }));
      setToast({
        id: makeId('break', now),
        threshold: 0,
        message: 'Break finished. Ready for one focused task?',
        createdAt: now,
        date: todayKey,
      });
    }
  }, [data.timer.durationSeconds, data.timer.endAt, data.timer.mode, now, todayKey]);

  const completeOnboarding = useCallback((profile: Profile) => {
    setData((current) => ({ ...current, profile }));
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setData((current) =>
      current.profile
        ? { ...current, profile: { ...current.profile, ...patch } }
        : current,
    );
  }, []);

  const addUsage = useCallback(
    (
      date: string,
      minutes: number,
      category: string,
      durationSeconds?: number,
    ) => {
      const createdAt = Date.now();
      const entry: UsageEntry = {
        id: makeId('usage', createdAt),
        date,
        minutes,
        category,
        createdAt,
        durationSeconds,
      };
      setData((current) => ({
        ...current,
        entries: [entry, ...current.entries].slice(0, 1000),
      }));
    },
    [],
  );

  const updateUsage = useCallback(
    (id: string, patch: Pick<UsageEntry, 'minutes' | 'category' | 'durationSeconds'>) => {
      setData((current) => ({
        ...current,
        entries: current.entries.map((entry) =>
          entry.id === id ? { ...entry, ...patch } : entry,
        ),
      }));
    },
    [],
  );

  const deleteUsage = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== id),
    }));
  }, []);

  const startTracking = useCallback((category: string) => {
    setData((current) =>
      current.tracking
        ? current
        : { ...current, tracking: { startedAt: Date.now(), category } },
    );
  }, []);

  const stopTracking = useCallback(() => {
    setData((current) => {
      if (!current.tracking) return current;
      const stoppedAt = Date.now();
      const elapsedSeconds = Math.max(
        1,
        Math.round((stoppedAt - current.tracking.startedAt) / 1000),
      );
      const entry: UsageEntry = {
        id: makeId('usage', stoppedAt),
        date: dateKey(new Date(current.tracking.startedAt)),
        minutes: Math.floor(elapsedSeconds / 60),
        category: current.tracking.category,
        createdAt: stoppedAt,
        durationSeconds: elapsedSeconds,
      };
      return {
        ...current,
        tracking: null,
        entries: [entry, ...current.entries].slice(0, 1000),
      };
    });
  }, []);

  const completeTask = useCallback((taskId: string) => {
    const today = dateKey();
    setData((current) => {
      const done = current.completedTasks[today] ?? [];
      return {
        ...current,
        completedTasks: {
          ...current.completedTasks,
          [today]: done.includes(taskId)
            ? done.filter((id) => id !== taskId)
            : [...done, taskId],
        },
      };
    });
  }, []);

  const isTaskComplete = useCallback(
    (taskId: string) => (data.completedTasks[dateKey()] ?? []).includes(taskId),
    [data.completedTasks],
  );

  const coachSnapshotRef = useRef({
    messages: data.messages,
    profile: data.profile,
    todayMinutes,
    weeklyAverageMinutes,
    sessionsToday,
    timeSavedMinutes,
  });
  coachSnapshotRef.current = {
    messages: data.messages,
    profile: data.profile,
    todayMinutes,
    weeklyAverageMinutes,
    sessionsToday,
    timeSavedMinutes,
  };

  const sendCoachMessage = useCallback(
    (message: string) => {
      const trimmed = message.trim();
      if (!trimmed || coachLoading) return;
      const createdAt = Date.now();
      const userMessage = {
        id: makeId('you', createdAt),
        role: 'you' as const,
        text: trimmed,
        createdAt,
      };
      setData((current) => ({
        ...current,
        messages: [...current.messages, userMessage].slice(-80),
      }));
      setCoachLoading(true);

      coachRequestRef.current?.abort();
      const requestId = ++coachRequestIdRef.current;
      const controller = new AbortController();
      coachRequestRef.current = controller;

      const snap = coachSnapshotRef.current;

      // Build conversation history for context
      const history = snap.messages.slice(-20).map((m) => ({
        role: (m.role === 'you' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.text,
      }));

      const context = snap.profile
        ? {
            todayMinutes: snap.todayMinutes,
            goalMinutes: snap.profile.goalMinutes,
            typicalMinutes: snap.profile.typicalMinutes,
            weeklyAverage: snap.weeklyAverageMinutes,
            sessionsToday: snap.sessionsToday,
            focusGoal: snap.profile.focusGoal,
            timeSaved: snap.timeSavedMinutes,
            distractions: snap.profile.distractions,
            alternatives: snap.profile.alternatives,
            motivation: snap.profile.motivation,
          }
        : undefined;

      const apiBase =
        process.env.EXPO_PUBLIC_API_URL ||
        (Platform.OS === 'web'
          ? (typeof window !== 'undefined' && window.location.origin) || ''
          : process.env.EXPO_PUBLIC_DOMAIN
            ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
            : 'http://localhost:3000');

      fetch(`${apiBase}/api/coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, context, history }),
        signal: controller.signal,
      })
        .then((res) => readCoachReply(res))
        .then((reply) => {
          if (requestId !== coachRequestIdRef.current || controller.signal.aborted) return;
          const replyAt = Date.now();
          const coachMsg = {
            id: makeId('coach', replyAt),
            role: 'coach' as const,
            text: reply,
            createdAt: replyAt,
          };
          setData((current) => ({
            ...current,
            messages: [...current.messages, coachMsg].slice(-80),
          }));
        })
        .catch((err: Error) => {
          if (requestId !== coachRequestIdRef.current || controller.signal.aborted) return;
          const errorAt = Date.now();
          const errorMsg = {
            id: makeId('coach', errorAt),
            role: 'coach' as const,
            text: err.message || 'AI koça ulaşılamadı. Lütfen tekrar deneyin.',
            createdAt: errorAt,
          };
          setData((current) => ({
            ...current,
            messages: [...current.messages, errorMsg].slice(-80),
          }));
        })
        .finally(() => {
          if (requestId === coachRequestIdRef.current && !controller.signal.aborted) {
            setCoachLoading(false);
            coachRequestRef.current = null;
          }
        });
    },
    [coachLoading],
  );

  const updateNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) => {
      setData((current) => ({
        ...current,
        notificationSettings: {
          ...current.notificationSettings,
          ...patch,
        },
      }));
    },
    [],
  );

  const requestNotifications = useCallback(async () => {
    if (Platform.OS === 'web') {
      if (
        typeof Notification === 'undefined' ||
        typeof window === 'undefined'
      ) {
        setNotificationPermission('unavailable');
        return 'unavailable';
      }
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      return permission;
    }
    try {
      const current = await Notifications.getPermissionsAsync();
      const result = current.granted
        ? current
        : await Notifications.requestPermissionsAsync();
      setNotificationPermission(result.status);
      setPermissionCanAskAgain(result.canAskAgain);
      setNativeNotificationsAllowed(result.granted);
      return result.status;
    } catch {
      setNotificationPermission('unavailable');
      setNotificationWarning('Device notification permission could not be requested.');
      return 'unavailable';
    }
  }, []);

  const startTimer = useCallback(() => {
    setData((current) => {
      if (current.timer.endAt) return current;
      const remaining = Math.max(1, current.timer.remainingSeconds);
      return {
        ...current,
        timer: {
          ...current.timer,
          remainingSeconds: remaining,
          endAt: Date.now() + remaining * 1000,
        },
      };
    });
  }, []);

  const pauseTimer = useCallback(() => {
    setData((current) => {
      if (!current.timer.endAt) return current;
      const remaining = Math.max(
        0,
        Math.ceil((current.timer.endAt - Date.now()) / 1000),
      );
      return {
        ...current,
        timer: { ...current.timer, remainingSeconds: remaining, endAt: null },
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setData((current) => ({
      ...current,
      timer: {
        ...current.timer,
        remainingSeconds: current.timer.durationSeconds,
        endAt: null,
      },
    }));
  }, []);

  const setFocusDuration = useCallback((minutes: number) => {
    const durationSeconds = minutes * 60;
    setData((current) => ({
      ...current,
      focusDurationSeconds: durationSeconds,
      timer: {
        mode: 'focus',
        durationSeconds,
        remainingSeconds: durationSeconds,
        endAt: null,
      },
    }));
  }, []);

  const setFocusDurationSeconds = useCallback((totalSeconds: number) => {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return;
    const durationSeconds = Math.max(1, Math.floor(totalSeconds));
    setData((current) => ({
      ...current,
      focusDurationSeconds: durationSeconds,
      timer: {
        mode: 'focus',
        durationSeconds,
        remainingSeconds: durationSeconds,
        endAt: null,
      },
    }));
  }, []);

  const setBreakMode = useCallback((mode: 'shortBreak' | 'longBreak') => {
    const durationSeconds = mode === 'shortBreak' ? 5 * 60 : 15 * 60;
    setData((current) => ({
      ...current,
      timer: {
        mode,
        durationSeconds,
        remainingSeconds: durationSeconds,
        endAt: null,
      },
    }));
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const checkUsageAccessState = useCallback(async () => {
    if (!autoUsageSupported) {
      setUsageAccessGranted(false);
      return false;
    }
    const granted = await checkUsageAccess();
    setUsageAccessGranted(granted);
    if (!granted) {
      setData((current) =>
        Object.keys(current.autoUsage).length
          ? { ...current, autoUsage: {} }
          : current,
      );
    }
    return granted;
  }, [autoUsageSupported]);

  const refreshAutoUsage = useCallback(async () => {
    if (!autoUsageSupported || !autoEnabledRef.current || !usageGrantedRef.current) return;
    const dates = lastSevenDays(Date.now());
    const next: Record<string, AutoUsageDay> = {};
    await Promise.all(
      dates.map(async (date) => {
        const day = await fetchDayUsage(date);
        if (day) next[date] = day;
      }),
    );
    const stillGranted = await checkUsageAccess();
    if (!stillGranted) {
      setUsageAccessGranted(false);
      setData((current) => ({ ...current, autoUsage: {} }));
      return;
    }
    if (Object.keys(next).length === 0) return;
    setData((current) => ({
      ...current,
      autoUsage: { ...current.autoUsage, ...next },
    }));
  }, [autoUsageSupported]);

  const setAutoUsageEnabled = useCallback((enabled: boolean) => {
    setData((current) => ({
      ...current,
      autoUsageEnabled: enabled,
      autoUsage: enabled ? current.autoUsage : {},
    }));
  }, []);

  const openUsageAccess = useCallback(() => openUsageAccessSettings(), []);

  useEffect(() => {
    void checkUsageAccessState();
  }, [checkUsageAccessState]);

  useEffect(() => {
    if (!data.autoUsageEnabled || !usageAccessGranted) return;
    void refreshAutoUsage();
    const interval = setInterval(() => {
      void refreshAutoUsage();
    }, 5 * 60_000);
    return () => clearInterval(interval);
  }, [data.autoUsageEnabled, usageAccessGranted, refreshAutoUsage]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void checkUsageAccessState().then((granted) => {
        if (granted && autoEnabledRef.current) void refreshAutoUsage();
      });
    });
    return () => subscription.remove();
  }, [checkUsageAccessState, refreshAutoUsage]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      ready,
      storageError,
      notificationWarning,
      notificationPermission,
      permissionCanAskAgain,
      todayKey,
      todayMinutes,
      yesterdayMinutes,
      weeklyAverageMinutes,
      weeklyData,
      timeSavedMinutes,
      sessionsToday,
      usageSource,
      autoUsageSupported,
      usageAccessGranted,
      setAutoUsageEnabled,
      refreshAutoUsage,
      refreshUsageAccess: checkUsageAccessState,
      openUsageAccessSettings: openUsageAccess,
      toast,
      completeOnboarding,
      updateProfile,
      addUsage,
      updateUsage,
      deleteUsage,
      startTracking,
      stopTracking,
      completeTask,
      isTaskComplete,
      sendCoachMessage,
      coachLoading,
      clearToast,
      updateNotificationSettings,
      requestNotifications,
      startTimer,
      pauseTimer,
      resetTimer,
      setFocusDuration,
      setFocusDurationSeconds,
      setBreakMode,
    }),
    [
      addUsage,
      autoUsageSupported,
      checkUsageAccessState,
      clearToast,
      coachLoading,
      completeOnboarding,
      completeTask,
      data,
      deleteUsage,
      isTaskComplete,
      notificationPermission,
      notificationWarning,
      openUsageAccess,
      pauseTimer,
      permissionCanAskAgain,
      ready,
      refreshAutoUsage,
      requestNotifications,
      resetTimer,
      sendCoachMessage,
      setAutoUsageEnabled,
      sessionsToday,
      setBreakMode,
      setFocusDuration,
      setFocusDurationSeconds,
      startTimer,
      startTracking,
      stopTracking,
      storageError,
      timeSavedMinutes,
      toast,
      todayKey,
      usageAccessGranted,
      usageSource,
      todayMinutes,
      updateNotificationSettings,
      updateProfile,
      updateUsage,
      weeklyAverageMinutes,
      weeklyData,
      yesterdayMinutes,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      <TimerContext.Provider value={timerValue}>{children}</TimerContext.Provider>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used within AppProvider.');
  return value;
}

export function useTimer(): TimerContextValue {
  const value = useContext(TimerContext);
  if (!value) throw new Error('useTimer must be used within AppProvider.');
  return value;
}
