import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppButton, BodyText, Chip, Field, IconButton, Panel, Screen, SectionTitle } from '@/components/Primitives';
import { useApp, useTimer } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { dayLabel, formatClock, formatDuration, shiftDateKey } from '@/lib/dates';
import { USAGE_CATEGORIES } from '@/types/app';

export default function TrackScreen() {
  const colors = useColors();
  const {
    data,
    todayKey,
    todayMinutes,
    startTracking,
    stopTracking,
    addUsage,
    updateUsage,
    deleteUsage,
    usageSource,
  } = useApp();
  const { trackingSeconds } = useTimer();
  const today = todayKey;
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => shiftDateKey(today, index - 6)),
    [today],
  );
  const [selectedDate, setSelectedDate] = useState(today);
  const [minutesInput, setMinutesInput] = useState('');
  const [secondsInput, setSecondsInput] = useState('');
  const [unit, setUnit] = useState<'min' | 'hr'>('min');
  const [category, setCategory] = useState<string>(USAGE_CATEGORIES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const selectedEntries = useMemo(
    () =>
      data.entries
        .filter((entry) => entry.date === selectedDate)
        .sort((first, second) => second.createdAt - first.createdAt),
    [data.entries, selectedDate],
  );
  const selectedTotal = useMemo(
    () =>
      selectedEntries.reduce(
        (sum, entry) => sum + (entry.durationSeconds ?? entry.minutes * 60),
        0,
      ) / 60,
    [selectedEntries],
  );

  function beginEdit(entry: (typeof data.entries)[number]) {
    setEditingId(entry.id);
    setMinutesInput(String(entry.minutes));
    setSecondsInput(String((entry.durationSeconds ?? entry.minutes * 60) % 60));
    setUnit('min');
    setCategory(entry.category);
    setError('');
  }

  function saveEntry() {
    const entered = Number(minutesInput);
    const extraSeconds = Number(secondsInput || 0);
    const fromMinutes = unit === 'hr' ? entered * 3600 : entered * 60;
    const totalSeconds = Math.round(fromMinutes + extraSeconds);
    if (
      !Number.isFinite(fromMinutes) ||
      !Number.isFinite(extraSeconds) ||
      entered < 0 ||
      extraSeconds < 0 ||
      extraSeconds > 59 ||
      totalSeconds <= 0 ||
      totalSeconds > 86_400
    ) {
      setError('Enter a time greater than zero and no more than 24 hours.');
      return;
    }
    const minutes = Math.floor(totalSeconds / 60);
    if (editingId) {
      updateUsage(editingId, { minutes, category, durationSeconds: totalSeconds });
      setEditingId(null);
    } else {
      addUsage(selectedDate, minutes, category, totalSeconds);
    }
    setMinutesInput('');
    setSecondsInput('');
    setError('');
  }

  return (
    <Screen title="Screen time" eyebrow="TRACK / YOUR CHOICE">
      <Panel style={styles.trackerIntro}>
        <View style={[styles.introIcon, { backgroundColor: colors.accent }]}>
          <Feather name="smartphone" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.introTitle, { color: colors.foreground }]}>
            Log what you notice
          </Text>
          <BodyText>Phone usage is entered by you. UNPLUG cannot read usage from other apps.</BodyText>
        </View>
      </Panel>

      <Panel style={styles.livePanel}>
        <View style={styles.liveTop}>
          <View style={{ gap: 4 }}>
            <Text style={[styles.overline, { color: colors.mutedForeground }]}>
              {data.tracking
                ? 'SESSION IN PROGRESS'
                : usageSource === 'auto'
                  ? 'AUTOMATIC TRACKING'
                  : 'LIVE SESSION TIMER'}
            </Text>
            <Text style={[styles.liveNumber, { color: colors.foreground }]}>
              {data.tracking ? formatClock(trackingSeconds) : formatDuration(todayMinutes)}
            </Text>
          </View>
          <View
            style={[
              styles.liveDot,
              { backgroundColor: data.tracking ? colors.primary : colors.mutedForeground },
            ]}
          />
        </View>
        {data.tracking ? (
          <>
            <Text style={[styles.liveHint, { color: colors.mutedForeground }]}>
              Tracking {data.tracking.category.toLowerCase()} · continues while this app is open or away
            </Text>
            <AppButton label="Stop and save session" icon="square" onPress={stopTracking} testID="stop-usage-session" />
          </>
        ) : (
          <>
            <View style={styles.chips}>
              {USAGE_CATEGORIES.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  selected={category === item}
                  onPress={() => setCategory(item)}
                />
              ))}
            </View>
            <AppButton
              label="Start usage timer"
              icon="play"
              onPress={() => startTracking(category)}
              testID="start-usage-session"
            />
          </>
        )}
      </Panel>

      <SectionTitle title="Daily entries" />
      <View style={styles.dayRail}>
        {days.map((day) => (
          <Chip
            key={day}
            label={day === today ? 'Today' : dayLabel(day, true)}
            selected={selectedDate === day}
            onPress={() => {
              setSelectedDate(day);
              setEditingId(null);
              setMinutesInput('');
              setSecondsInput('');
            }}
            testID={`select-day-${day}`}
          />
        ))}
      </View>

      <Panel>
        <View style={styles.entryHeading}>
          <View style={{ gap: 4 }}>
            <Text style={[styles.entryDate, { color: colors.foreground }]}>
              {selectedDate === today ? 'Today' : dayLabel(selectedDate)}
            </Text>
            <Text style={[styles.liveHint, { color: colors.mutedForeground }]}>
              {selectedEntries.length} {selectedEntries.length === 1 ? 'entry' : 'entries'}
            </Text>
          </View>
          <Text style={[styles.total, { color: colors.primary }]}>
            {formatDuration(selectedTotal + (selectedDate === today ? Math.floor(trackingSeconds / 60) : 0))}
          </Text>
        </View>

        {selectedEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="clock" size={18} color={colors.mutedForeground} />
            <BodyText>No entries for this day yet. Add an estimate below or run the timer.</BodyText>
          </View>
        ) : (
          <View style={styles.entryList}>
            {selectedEntries.map((entry) => (
              <View
                key={entry.id}
                style={[styles.entryRow, { borderTopColor: colors.border }]}
              >
                <View style={styles.entryMark}>
                  <Feather name="circle" size={13} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.entryCategory, { color: colors.foreground }]}>
                    {entry.category}
                  </Text>
                  <Text style={[styles.liveHint, { color: colors.mutedForeground }]}>
                    {new Date(entry.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </Text>
                </View>
                <Text style={[styles.entryMinutes, { color: colors.foreground }]}>
                  {entry.durationSeconds
                    ? formatClock(entry.durationSeconds)
                    : formatDuration(entry.minutes)}
                </Text>
                <IconButton icon="edit-2" label={`Edit ${entry.category} entry`} onPress={() => beginEdit(entry)} />
                <IconButton
                  icon="trash-2"
                  label={`Delete ${entry.category} entry`}
                  destructive
                  onPress={() => {
                    deleteUsage(entry.id);
                    if (editingId === entry.id) {
                      setEditingId(null);
                      setMinutesInput('');
                      setSecondsInput('');
                    }
                  }}
                />
              </View>
            ))}
          </View>
        )}
      </Panel>

      <SectionTitle title={editingId ? 'Edit entry' : 'Add time manually'} />
      <Panel>
        <View style={styles.inputTop}>
          <View style={{ flex: 1 }}>
            <Field
              label={unit === 'hr' ? 'Hours' : 'Minutes'}
              value={minutesInput}
              onChangeText={setMinutesInput}
              keyboardType="decimal-pad"
              placeholder={unit === 'hr' ? '0.5' : '15'}
              testID="usage-duration"
            />
          </View>
          <View style={styles.unitChoices}>
            <Chip label="Min" selected={unit === 'min'} onPress={() => setUnit('min')} />
            <Chip label="Hours" selected={unit === 'hr'} onPress={() => setUnit('hr')} />
          </View>
        </View>
        <View style={styles.secondsRow}>
          <Field
            label="Seconds"
            value={secondsInput}
            onChangeText={(value) => {
              setSecondsInput(value);
              setError('');
            }}
            keyboardType="number-pad"
            placeholder="0"
            maxLength={2}
            testID="usage-seconds"
          />
        </View>
        <View style={styles.chips}>
          {USAGE_CATEGORIES.map((item) => (
            <Chip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />
          ))}
        </View>
        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
        ) : null}
        <View style={styles.actionRow}>
          {editingId ? (
            <AppButton
              label="Cancel edit"
              secondary
              icon="x"
              onPress={() => {
                setEditingId(null);
                setMinutesInput('');
                setSecondsInput('');
                setError('');
              }}
              style={{ flex: 1 }}
            />
          ) : null}
          <AppButton
            label={editingId ? 'Save changes' : 'Add entry'}
            icon={editingId ? 'check' : 'plus'}
            onPress={saveEntry}
            testID="save-usage-entry"
            style={{ flex: 1 }}
          />
        </View>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  trackerIntro: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 15 },
  introIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  introTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  livePanel: { gap: 14 },
  liveTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overline: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 1.2 },
  liveNumber: { fontFamily: 'Inter_700Bold', fontSize: 28, letterSpacing: -0.8 },
  liveDot: { width: 9, height: 9, borderRadius: 5 },
  liveHint: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayRail: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  entryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  entryDate: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  total: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  emptyState: { alignItems: 'center', gap: 9, paddingTop: 14, paddingBottom: 5 },
  entryList: { gap: 0 },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, marginTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  entryMark: { width: 25, height: 30, alignItems: 'center', justifyContent: 'center' },
  entryCategory: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  entryMinutes: { fontFamily: 'Inter_600SemiBold', fontSize: 12, marginRight: 3 },
  inputTop: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  secondsRow: { width: '48%' },
  unitChoices: { flexDirection: 'row', gap: 6, paddingBottom: 1 },
  error: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  actionRow: { flexDirection: 'row', gap: 9 },
});
