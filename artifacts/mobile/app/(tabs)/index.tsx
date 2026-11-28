import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  AppButton,
  BodyText,
  Metric,
  Panel,
  ProgressRing,
  Screen,
  SectionTitle,
} from '@/components/Primitives';
import { useApp, useTimer } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { currentPlanWeek, dailyInsight, planTasks } from '@/lib/coach';
import { dayLabel, formatDuration } from '@/lib/dates';

export default function HomeScreen() {
  const colors = useColors();
  const {
    data,
    todayKey,
    todayMinutes,
    yesterdayMinutes,
    weeklyAverageMinutes,
    weeklyData,
    timeSavedMinutes,
    sessionsToday,
    usageSource,
  } = useApp();
  const { trackingSeconds } = useTimer();
  const goal = data.profile?.goalMinutes ?? 180;
  const percent = goal > 0 ? Math.min(1, todayMinutes / goal) : 0;
  const difference = todayMinutes - yesterdayMinutes;
  const insight = useMemo(
    () => dailyInsight(data, todayMinutes, todayKey),
    [data, todayMinutes, todayKey],
  );
  const maxMinutes = useMemo(
    () => Math.max(1, ...weeklyData.map((day) => day.minutes)),
    [weeklyData],
  );
  const detoxWeek = data.profile
    ? currentPlanWeek(data.profile.createdAt, Date.now())
    : 1;
  const detoxTasks = useMemo(() => planTasks(detoxWeek), [detoxWeek]);
  const detoxDone = (data.completedTasks[todayKey] ?? []).filter(
    (taskId) => detoxTasks.some((task) => task.id === taskId),
  ).length;

  return (
    <Screen title="Your day" eyebrow="UNPLUG / OVERVIEW">
      <Panel style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>
              SCREEN TIME TODAY
            </Text>
            <Text style={[styles.cardSub, { color: colors.foreground }]}>
              {data.tracking
                ? 'A session is running'
                : usageSource === 'auto'
                  ? 'Automatic · Android'
                  : 'Your time, in perspective'}
            </Text>
          </View>
          <Feather name="activity" size={19} color={colors.primary} />
        </View>
        <View style={styles.ringWrap}>
          <ProgressRing size={178} progress={percent} strokeWidth={11}>
            <View style={styles.ringText}>
              <Text style={[styles.ringValue, { color: colors.foreground }]}>
                {formatDuration(todayMinutes)}
              </Text>
              <Text style={[styles.ringCaption, { color: colors.mutedForeground }]}>
                of {formatDuration(goal)}
              </Text>
              {trackingSeconds > 0 ? (
                <Text style={[styles.liveCaption, { color: colors.primary }]}>LIVE</Text>
              ) : null}
            </View>
          </ProgressRing>
        </View>
        <View style={[styles.goalRow, { borderTopColor: colors.border }]}>
          <View style={{ gap: 3 }}>
            <Text style={[styles.goalLabel, { color: colors.mutedForeground }]}>
              {todayMinutes >= goal ? 'Daily limit reached' : 'Time remaining'}
            </Text>
            <Text style={[styles.goalValue, { color: colors.foreground }]}>
              {todayMinutes >= goal
                ? 'One choice at a time'
                : formatDuration(goal - todayMinutes)}
            </Text>
          </View>
          <AppButton
            label={data.tracking ? 'View timer' : 'Log time'}
            icon={data.tracking ? 'clock' : 'plus'}
            onPress={() => router.push('/(tabs)/track')}
            style={styles.logButton}
            testID="dashboard-log-time"
          />
        </View>
      </Panel>

      <View style={styles.metricGrid}>
        <Metric
          icon="bar-chart-2"
          label="Weekly average"
          value={
            weeklyAverageMinutes === null ? '—' : formatDuration(weeklyAverageMinutes)
          }
          footnote={weeklyAverageMinutes === null ? 'Log a day to begin' : 'per logged day'}
        />
        <Metric
          icon={difference <= 0 ? 'trending-down' : 'trending-up'}
          label="vs yesterday"
          value={
            yesterdayMinutes === 0 && todayMinutes === 0
              ? '—'
              : `${difference > 0 ? '+' : difference < 0 ? '−' : ''}${formatDuration(Math.abs(difference))}`
          }
          footnote={difference <= 0 ? 'Less time today' : 'More time today'}
        />
        <Metric
          icon="target"
          label="Focus sessions"
          value={String(sessionsToday)}
          footnote={`of ${data.profile?.focusGoal ?? 2} daily`}
        />
        <Metric
          icon="sun"
          label="Time reclaimed"
          value={formatDuration(timeSavedMinutes)}
          footnote="vs your usual day"
        />
      </View>

      <Panel style={styles.insight}>
        <View style={[styles.insightMark, { backgroundColor: colors.accent }]}>
          <Feather name="sunrise" size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.insightTitle, { color: colors.foreground }]}>
            A note for today
          </Text>
          <BodyText>{insight}</BodyText>
        </View>
      </Panel>

      <SectionTitle title="This week" />
      <Panel style={styles.chartPanel}>
        <View style={styles.chartLegend}>
          <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.chartCaption, { color: colors.mutedForeground }]}>
            Minutes logged each day
          </Text>
        </View>
        <View style={styles.chart}>
          {weeklyData.map((day) => {
            const isToday = day.date === todayKey;
            const height = day.minutes
              ? Math.max(12, (day.minutes / maxMinutes) * 112)
              : 4;
            return (
              <View key={day.date} style={styles.barGroup}>
                <Text style={[styles.barValue, { color: colors.mutedForeground }]}>
                  {day.minutes ? day.minutes : ''}
                </Text>
                <View style={[styles.barTrack, { backgroundColor: colors.secondary }]}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height,
                        backgroundColor: isToday ? colors.primary : colors.accent,
                        borderColor: isToday ? colors.primary : colors.border,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.dayLabel,
                    { color: isToday ? colors.primary : colors.mutedForeground },
                  ]}
                >
                  {dayLabel(day.date, true)}
                </Text>
              </View>
            );
          })}
        </View>
      </Panel>

      <Panel style={styles.planCard}>
        <View style={[styles.planIcon, { backgroundColor: colors.accent }]}>
          <Feather name="heart" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.planTitle, { color: colors.foreground }]}>
            Detox progress · week {detoxWeek} of 4
          </Text>
          <BodyText>
            {`${detoxDone} of ${detoxTasks.length} actions complete today. ${
              data.profile?.alternatives[0]
                ? `Make room for ${data.profile.alternatives[0].toLowerCase()} today.`
                : 'Choose one moment today to leave your phone behind.'
            }`}
          </BodyText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open detox plan"
          onPress={() => router.push('/(tabs)/plan')}
          hitSlop={10}
        >
          <Feather name="arrow-up-right" size={20} color={colors.primary} />
        </Pressable>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 18, gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 1.3 },
  cardSub: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  ringWrap: { alignItems: 'center', paddingVertical: 4 },
  ringText: { alignItems: 'center', gap: 3 },
  ringValue: { fontFamily: 'Inter_700Bold', fontSize: 30, letterSpacing: -1.4 },
  ringCaption: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  liveCaption: { fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.6, marginTop: 2 },
  goalRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalLabel: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  goalValue: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  logButton: { minHeight: 42, paddingHorizontal: 13, borderRadius: 14 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  insight: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  insightMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  chartPanel: { gap: 14 },
  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  chartCaption: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  chart: {
    height: 156,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  barGroup: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 7,
  },
  barValue: { height: 13, fontFamily: 'Inter_500Medium', fontSize: 9 },
  barTrack: {
    width: '100%',
    height: 116,
    borderRadius: 9,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: 8, borderWidth: 1 },
  dayLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  planIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
