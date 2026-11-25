import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BodyText, Panel, ProgressRing, Screen, SectionTitle } from '@/components/Primitives';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { currentPlanWeek, planTasks } from '@/lib/coach';
import { dateKey, formatDuration } from '@/lib/dates';

const weekSummaries = [
  'Start with small, manageable changes.',
  'Add a couple of clear phone-free spaces.',
  'Build a repeatable focus rhythm.',
  'Keep the habits that fit your real life.',
];

export default function PlanScreen() {
  const colors = useColors();
  const { data, now, sessionsToday, completeTask, isTaskComplete } = useApp();
  const profile = data.profile;
  const week = profile ? currentPlanWeek(profile.createdAt, now) : 1;
  const tasks = planTasks(week);
  const doneCount = tasks.filter((task) => isTaskComplete(task.id)).length;
  const progress = tasks.length ? doneCount / tasks.length : 0;

  return (
    <Screen title="Detox plan" eyebrow="PLAN / STEADY CHANGE">
      <Panel style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text style={[styles.weekLabel, { color: colors.primary }]}>WEEK {week} OF 4</Text>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            {week === 1
              ? 'Make a little space'
              : week === 2
                ? 'Create phone-free moments'
                : week === 3
                  ? 'Practice deeper focus'
                  : 'Keep what works'}
          </Text>
          <BodyText>{weekSummaries[week - 1]}</BodyText>
        </View>
        <ProgressRing size={84} progress={progress} strokeWidth={7}>
          <View style={styles.progressCenter}>
            <Text style={[styles.progressValue, { color: colors.foreground }]}>
              {doneCount}/{tasks.length}
            </Text>
            <Text style={[styles.progressCaption, { color: colors.mutedForeground }]}>today</Text>
          </View>
        </ProgressRing>
      </Panel>

      <Panel style={styles.goalPanel}>
        <View style={styles.goalItem}>
          <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>DAILY LIMIT</Text>
          <Text style={[styles.goalValue, { color: colors.foreground }]}>
            {profile ? formatDuration(profile.goalMinutes) : '—'}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.goalItem}>
          <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>FOCUS GOAL</Text>
          <Text style={[styles.goalValue, { color: colors.foreground }]}>
            {profile?.focusGoal ?? 2} sessions
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.goalItem}>
          <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>TODAY</Text>
          <Text style={[styles.goalValue, { color: colors.foreground }]}>
            {sessionsToday} done
          </Text>
        </View>
      </Panel>

      <SectionTitle title="Today's actions" />
      <Panel style={styles.tasksPanel}>
        {tasks.map((task, index) => {
          const complete = isTaskComplete(task.id);
          return (
            <Pressable
              key={task.id}
              testID={`detox-task-${index + 1}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: complete }}
              onPress={() => completeTask(task.id)}
              style={({ pressed }) => [
                styles.taskRow,
                index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: complete ? colors.primary : 'transparent',
                    borderColor: complete ? colors.primary : colors.border,
                  },
                ]}
              >
                {complete ? (
                  <Feather name="check" size={14} color={colors.primaryForeground} />
                ) : null}
              </View>
              <Text
                style={[
                  styles.taskText,
                  { color: complete ? colors.mutedForeground : colors.foreground },
                  complete && styles.taskDone,
                ]}
              >
                {task.title}
              </Text>
              <Feather name="arrow-right" size={15} color={colors.mutedForeground} />
            </Pressable>
          );
        })}
      </Panel>

      <Panel style={styles.planNote}>
        <View style={[styles.planIcon, { backgroundColor: colors.accent }]}>
          <Feather name="heart" size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={[styles.noteTitle, { color: colors.foreground }]}>
            Your reason
          </Text>
          <BodyText>
            {profile?.motivation || 'Choose a reason that makes more space feel worthwhile.'}
          </BodyText>
        </View>
      </Panel>

      <Text style={[styles.resetNote, { color: colors.mutedForeground }]}>
        Tasks reset each day. Your plan moves forward every seven days and stays on this device.
      </Text>
      <Text style={[styles.dateText, { color: colors.mutedForeground }]}>{dateKey(new Date(now))}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 17 },
  heroCopy: { flex: 1, gap: 7 },
  weekLabel: { fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.5 },
  heroTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, letterSpacing: -0.4 },
  progressCenter: { alignItems: 'center', gap: 1 },
  progressValue: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  progressCaption: { fontFamily: 'Inter_500Medium', fontSize: 9 },
  goalPanel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 15, paddingHorizontal: 13 },
  goalItem: { flex: 1, alignItems: 'center', gap: 5 },
  smallLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 8, letterSpacing: 0.9 },
  goalValue: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  divider: { width: StyleSheet.hairlineWidth, height: 32 },
  tasksPanel: { padding: 8 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 15 },
  checkCircle: { width: 23, height: 23, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  taskText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
  taskDone: { textDecorationLine: 'line-through' },
  planNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  planIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  noteTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  resetNote: { fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 16, textAlign: 'center', paddingHorizontal: 12 },
  dateText: { fontFamily: 'Inter_400Regular', fontSize: 9, textAlign: 'center' },
});
