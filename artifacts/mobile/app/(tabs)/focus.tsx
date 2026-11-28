import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppButton, BodyText, Chip, Field, Panel, ProgressRing, Screen, SectionTitle } from '@/components/Primitives';
import { useApp, useTimer } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { dateKey, formatClock, formatDuration } from '@/lib/dates';

const focusLengths = [25, 40, 50];

export default function FocusScreen() {
  const colors = useColors();
  const {
    data,
    sessionsToday,
    startTimer,
    pauseTimer,
    resetTimer,
    setFocusDuration,
    setFocusDurationSeconds,
    setBreakMode,
  } = useApp();
  const { timerSecondsLeft } = useTimer();
  const timer = data.timer;
  const progress = timer.durationSeconds
    ? (timer.durationSeconds - timerSecondsLeft) / timer.durationSeconds
    : 0;
  const modeTitle =
    timer.mode === 'focus'
      ? 'FOCUS SESSION'
      : timer.mode === 'shortBreak'
        ? 'SHORT BREAK'
        : 'LONG BREAK';
  const todayKey = dateKey();
  const todaysSessions = useMemo(
    () => data.focusSessions.filter((session) => session.date === todayKey).slice(0, 5),
    [data.focusSessions, todayKey],
  );
  const [customMinutes, setCustomMinutes] = useState('1');
  const [customSeconds, setCustomSeconds] = useState('30');
  const [showCustom, setShowCustom] = useState(false);
  const [customError, setCustomError] = useState('');
  const isCustom =
    timer.mode === 'focus' && !focusLengths.includes(timer.durationSeconds / 60);

  function applyCustomDuration() {
    const minutes = Number(customMinutes);
    const seconds = Number(customSeconds);
    const total = minutes * 60 + seconds;
    if (
      !Number.isInteger(minutes) ||
      !Number.isInteger(seconds) ||
      minutes < 0 ||
      minutes > 180 ||
      seconds < 0 ||
      seconds > 59 ||
      total <= 0
    ) {
      setCustomError('Enter 0–180 minutes and 0–59 seconds (not both zero).');
      return;
    }
    setFocusDurationSeconds(total);
    setCustomError('');
    setShowCustom(false);
  }

  return (
    <Screen title="Focus mode" eyebrow="FOCUS / ONE THING">
      <Panel style={styles.timerPanel}>
        <View style={styles.timerTop}>
          <View style={styles.modeBadge}>
            <Feather
              name={timer.mode === 'focus' ? 'target' : 'coffee'}
              size={13}
              color={colors.primary}
            />
            <Text style={[styles.modeText, { color: colors.primary }]}>{modeTitle}</Text>
          </View>
          <Text style={[styles.goalText, { color: colors.mutedForeground }]}>
            {sessionsToday}/{data.profile?.focusGoal ?? 2} today
          </Text>
        </View>
        <View style={styles.timerRing}>
          <ProgressRing size={242} progress={progress} strokeWidth={9}>
            <View style={styles.timerCenter}>
              <Text style={[styles.timerDigits, { color: colors.foreground }]}>
                {formatClock(timerSecondsLeft)}
              </Text>
              <Text style={[styles.timerCaption, { color: colors.mutedForeground }]}>
                {timer.endAt ? 'Stay with this moment' : 'Ready when you are'}
              </Text>
            </View>
          </ProgressRing>
        </View>
        <View style={styles.timerActions}>
          <AppButton
            label={timer.endAt ? 'Pause' : timerSecondsLeft < timer.durationSeconds ? 'Resume' : 'Start focus'}
            icon={timer.endAt ? 'pause' : 'play'}
            onPress={timer.endAt ? pauseTimer : startTimer}
            testID="toggle-focus-timer"
            style={{ flex: 1 }}
          />
          <AppButton
            label="Reset"
            icon="rotate-ccw"
            secondary
            onPress={resetTimer}
            testID="reset-focus-timer"
          />
        </View>
        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          No phone blocking is applied. Place your device out of reach for a quieter session.
        </Text>
      </Panel>

      <SectionTitle title="Choose a rhythm" />
      <Panel style={styles.choicesPanel}>
        <Text style={[styles.choiceLabel, { color: colors.mutedForeground }]}>FOCUS</Text>
        <View style={styles.chips}>
          {focusLengths.map((minutes) => (
            <Chip
              key={minutes}
              label={`${minutes} min`}
              selected={timer.mode === 'focus' && timer.durationSeconds === minutes * 60}
              onPress={() => setFocusDuration(minutes)}
              testID={`focus-duration-${minutes}`}
            />
          ))}
          <Chip
            label="Custom"
            selected={isCustom}
            onPress={() => setShowCustom((visible) => !visible)}
            testID="focus-custom-toggle"
          />
        </View>
        {showCustom ? (
          <View style={styles.customPanel}>
            <View style={styles.customRow}>
              <View style={{ flex: 1 }}>
                <Field
                  label="Minutes"
                  value={customMinutes}
                  onChangeText={(value) => {
                    setCustomMinutes(value);
                    setCustomError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={3}
                  testID="focus-custom-minutes"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Seconds"
                  value={customSeconds}
                  onChangeText={(value) => {
                    setCustomSeconds(value);
                    setCustomError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  testID="focus-custom-seconds"
                />
              </View>
            </View>
            {customError ? (
              <Text style={[styles.customError, { color: colors.destructive }]}>
                {customError}
              </Text>
            ) : null}
            <AppButton
              label="Set duration"
              icon="check"
              onPress={applyCustomDuration}
              testID="focus-custom-apply"
            />
          </View>
        ) : null}
        <Text style={[styles.choiceLabel, { color: colors.mutedForeground }]}>BREAK</Text>
        <View style={styles.chips}>
          <Chip
            label="5 min · short"
            selected={timer.mode === 'shortBreak'}
            onPress={() => setBreakMode('shortBreak')}
          />
          <Chip
            label="15 min · long"
            selected={timer.mode === 'longBreak'}
            onPress={() => setBreakMode('longBreak')}
          />
        </View>
      </Panel>

      <Panel style={styles.goalCard}>
        <View style={[styles.goalIcon, { backgroundColor: colors.accent }]}>
          <Feather name="check-circle" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.goalTitle, { color: colors.foreground }]}>Daily focus goal</Text>
          <BodyText>
            {sessionsToday >= (data.profile?.focusGoal ?? 2)
              ? 'You reached your target today. Keep it sustainable.'
              : `${Math.max(0, (data.profile?.focusGoal ?? 2) - sessionsToday)} more complete ${(data.profile?.focusGoal ?? 2) - sessionsToday === 1 ? 'session' : 'sessions'} to reach your goal.`}
          </BodyText>
        </View>
      </Panel>

      <SectionTitle title="Recent sessions" />
      <Panel>
        {todaysSessions.length ? (
          todaysSessions.map((session, index) => (
            <View
              key={session.id}
              style={[
                styles.sessionRow,
                index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
              ]}
            >
              <Feather name="check" size={16} color={colors.primary} />
              <Text style={[styles.sessionText, { color: colors.foreground }]}>
                {session.durationSeconds
                  ? formatClock(session.durationSeconds)
                  : formatDuration(session.durationMinutes)}{' '}
                focus
              </Text>
              <Text style={[styles.sessionTime, { color: colors.mutedForeground }]}>
                {new Date(session.completedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </Text>
            </View>
          ))
        ) : (
          <BodyText>Completed sessions will appear here. The timer only records a session when it finishes.</BodyText>
        )}
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  timerPanel: { alignItems: 'center', padding: 20, gap: 16 },
  timerTop: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeText: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.1 },
  goalText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  timerRing: { paddingVertical: 7 },
  timerCenter: { alignItems: 'center', gap: 6 },
  timerDigits: { fontFamily: 'Inter_700Bold', fontSize: 46, letterSpacing: -2 },
  timerCaption: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  timerActions: { alignSelf: 'stretch', flexDirection: 'row', gap: 9 },
  note: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 16 },
  choicesPanel: { gap: 10 },
  customPanel: { gap: 10, paddingTop: 2 },
  customRow: { flexDirection: 'row', gap: 10 },
  customError: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  choiceLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 1.3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalCard: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  goalIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  goalTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  sessionText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 13 },
  sessionTime: { fontFamily: 'Inter_400Regular', fontSize: 11 },
});
