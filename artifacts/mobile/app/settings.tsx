import React, { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppButton, BodyText, Chip, Field, Panel, Screen, SectionTitle } from '@/components/Primitives';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import type { NotificationTone } from '@/types/app';

const frequencies = [5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180, 240];
const tones: { value: NotificationTone; label: string; note: string }[] = [
  { value: 'gentle', label: 'Gentle', note: 'A quiet suggestion' },
  { value: 'balanced', label: 'Balanced', note: 'A clear reminder' },
  { value: 'strict', label: 'Strict', note: 'A direct nudge' },
];

export default function SettingsScreen() {
  const colors = useColors();
  const {
    data,
    storageError,
    notificationWarning,
    notificationPermission,
    permissionCanAskAgain,
    updateProfile,
    updateNotificationSettings,
    requestNotifications,
    autoUsageSupported,
    usageAccessGranted,
    setAutoUsageEnabled,
    refreshUsageAccess,
    openUsageAccessSettings: openUsageAccess,
  } = useApp();
  const [goal, setGoal] = useState(String(data.profile?.goalMinutes ?? 180));
  const [focusGoal, setFocusGoal] = useState(String(data.profile?.focusGoal ?? 2));
  const [customFrequency, setCustomFrequency] = useState(
    String(data.notificationSettings.frequencyMinutes),
  );
  const [quietStart, setQuietStart] = useState(data.notificationSettings.quietStart);
  const [quietEnd, setQuietEnd] = useState(data.notificationSettings.quietEnd);
  const [permissionMessage, setPermissionMessage] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    setGoal(String(data.profile?.goalMinutes ?? 180));
    setFocusGoal(String(data.profile?.focusGoal ?? 2));
  }, [data.profile?.focusGoal, data.profile?.goalMinutes]);

  useEffect(() => {
    setCustomFrequency(String(data.notificationSettings.frequencyMinutes));
    setQuietStart(data.notificationSettings.quietStart);
    setQuietEnd(data.notificationSettings.quietEnd);
  }, [
    data.notificationSettings.frequencyMinutes,
    data.notificationSettings.quietEnd,
    data.notificationSettings.quietStart,
  ]);

  function saveGoals() {
    const minutes = Number(goal);
    const sessions = Number(focusGoal);
    if (!Number.isInteger(minutes) || minutes < 15 || minutes > 1440) {
      setSaveMessage('Set your daily limit between 15 and 1,440 minutes.');
      return;
    }
    if (!Number.isInteger(sessions) || sessions < 1 || sessions > 12) {
      setSaveMessage('Set a focus goal between 1 and 12 sessions.');
      return;
    }
    updateProfile({ goalMinutes: minutes, focusGoal: sessions });
    setSaveMessage('Your goals are saved.');
  }

  function saveNotificationDetails() {
    const frequency = Number(customFrequency);
    const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (!Number.isInteger(frequency) || frequency < 5 || frequency > 1440) {
      setSaveMessage('Choose a reminder interval between 5 and 1,440 minutes.');
      return;
    }
    if (!validTime(quietStart) || !validTime(quietEnd)) {
      setSaveMessage('Quiet hours need to use 24-hour time, such as 22:00.');
      return;
    }
    updateNotificationSettings({
      frequencyMinutes: frequency,
      quietStart,
      quietEnd,
    });
    setSaveMessage('Reminder preferences are saved.');
  }

  async function requestPermission() {
    const result = await requestNotifications();
    if (result === 'unavailable') {
      setPermissionMessage(
        'Notifications are unavailable on this device. In-app reminders still work while UNPLUG is open.',
      );
    } else if (result === 'granted') {
      setPermissionMessage('Notifications are allowed. Alerts are generated when UNPLUG detects a logged-time threshold.');
    } else if (result === 'denied') {
      setPermissionMessage('Notifications are currently blocked. You can allow them in device or browser settings.');
    } else {
      setPermissionMessage('Notification permission was not changed.');
    }
  }

  return (
    <Screen title="Settings" eyebrow="YOUR PREFERENCES" showBack showSettings={false}>
      <Panel style={styles.intro}>
        <View style={[styles.iconBox, { backgroundColor: colors.accent }]}>
          <Feather name="settings" size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.panelTitle, { color: colors.foreground }]}>
            Keep your goals realistic
          </Text>
          <BodyText>Small, repeatable targets are more useful than perfect numbers.</BodyText>
        </View>
      </Panel>

      <SectionTitle title="Daily goals" />
      <Panel>
        <Field
          label="Screen-time limit (minutes)"
          value={goal}
          onChangeText={(value) => {
            setGoal(value);
            setSaveMessage('');
          }}
          keyboardType="number-pad"
          testID="settings-screen-goal"
        />
        <Field
          label="Completed focus sessions per day"
          value={focusGoal}
          onChangeText={(value) => {
            setFocusGoal(value);
            setSaveMessage('');
          }}
          keyboardType="number-pad"
          testID="settings-focus-goal"
        />
        <AppButton label="Save goals" icon="check" onPress={saveGoals} testID="save-goals" />
      </Panel>

      <SectionTitle title="Screen-time nudges" />
      <Panel>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.panelTitle, { color: colors.foreground }]}>
              In-app reminders
            </Text>
            <BodyText>
              {data.notificationSettings.enabled
                ? 'A nudge appears once when each time threshold is reached.'
                : 'Turn on reminders to receive a gentle prompt as your logged time adds up.'}
            </BodyText>
          </View>
          <AppButton
            label={data.notificationSettings.enabled ? 'On' : 'Off'}
            icon={data.notificationSettings.enabled ? 'bell' : 'bell-off'}
            secondary={!data.notificationSettings.enabled}
            onPress={() => {
              updateNotificationSettings({ enabled: !data.notificationSettings.enabled });
              setSaveMessage('');
            }}
            style={styles.toggleButton}
            testID="toggle-reminders"
          />
        </View>

        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Text style={[styles.fieldTitle, { color: colors.foreground }]}>Reminder interval</Text>
        <View style={styles.chips}>
          {frequencies.map((minutes) => (
            <Chip
              key={minutes}
              label={`${minutes}m`}
              selected={data.notificationSettings.frequencyMinutes === minutes}
              onPress={() => {
                setCustomFrequency(String(minutes));
                updateNotificationSettings({ frequencyMinutes: minutes });
              }}
              testID={`reminder-frequency-${minutes}`}
            />
          ))}
        </View>
        <Field
          label="Custom interval in minutes"
          value={customFrequency}
          onChangeText={setCustomFrequency}
          keyboardType="number-pad"
          hint="Use any interval from 5 minutes to 24 hours."
          testID="custom-reminder-frequency"
        />
        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Field
              label="Quiet hours start"
              value={quietStart}
              onChangeText={setQuietStart}
              placeholder="22:00"
              maxLength={5}
              testID="quiet-start"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Quiet hours end"
              value={quietEnd}
              onChangeText={setQuietEnd}
              placeholder="08:00"
              maxLength={5}
              testID="quiet-end"
            />
          </View>
        </View>
        <Text style={[styles.fieldTitle, { color: colors.foreground }]}>Reminder tone</Text>
        {tones.map((tone) => (
          <Chip
            key={tone.value}
            label={`${tone.label} · ${tone.note}`}
            selected={data.notificationSettings.tone === tone.value}
            onPress={() => updateNotificationSettings({ tone: tone.value })}
          />
        ))}
        <AppButton
          label="Save reminder preferences"
          icon="check"
          onPress={saveNotificationDetails}
          secondary
          testID="save-notification-settings"
        />
      </Panel>

      <SectionTitle title="Device notifications" />
      <Panel style={styles.permissionPanel}>
        <View style={[styles.permissionIcon, { backgroundColor: colors.accent }]}>
          <Feather name="bell" size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.panelTitle, { color: colors.foreground }]}>
            Allow alerts
          </Text>
          <BodyText>
            When allowed, a system alert accompanies an in-app reminder after a logged-time threshold. Automatic screen-time reading is configured separately below.
          </BodyText>
        </View>
        <AppButton
          label={notificationPermission === 'granted' ? 'Allowed' : 'Request'}
          icon="shield"
          secondary
          onPress={requestPermission}
          style={styles.permissionButton}
          testID="request-notification-permission"
        />
        {Platform.OS !== 'web' &&
        notificationPermission === 'denied' &&
        permissionCanAskAgain === false ? (
          <AppButton
            label="Open device settings"
            icon="external-link"
            secondary
            onPress={() => {
              Linking.openSettings().catch(() => {
                setPermissionMessage('Open this app’s settings on your device to allow notifications.');
              });
            }}
            style={styles.permissionButton}
            testID="open-device-notification-settings"
          />
        ) : null}
        {permissionMessage ? (
          <Text style={[styles.permissionMessage, { color: colors.mutedForeground }]}>
            {permissionMessage}
          </Text>
        ) : null}
        {notificationWarning ? (
          <Text style={[styles.permissionMessage, { color: colors.destructive }]}>
            {notificationWarning}
          </Text>
        ) : null}
      </Panel>

      {autoUsageSupported ? (
        <>
          <SectionTitle title="Automatic screen time" />
          <Panel style={styles.permissionPanel}>
            <View style={[styles.permissionIcon, { backgroundColor: colors.accent }]}>
              <Feather name="activity" size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.panelTitle, { color: colors.foreground }]}>
                Measure real usage on Android
              </Text>
              <BodyText>
                UNPLUG asks Android for your daily screen time so you do not have
                to type it in. Android calls this “Usage access”. The data stays
                on this device and is never sent to the AI coach.
              </BodyText>
              <Text
                style={[
                  styles.permissionMessage,
                  { color: usageAccessGranted ? colors.primary : colors.destructive },
                ]}
              >
                {usageAccessGranted ? 'Usage access granted' : 'Usage access not granted'}
              </Text>
            </View>
            <AppButton
              label={data.autoUsageEnabled ? 'On' : 'Off'}
              icon={data.autoUsageEnabled ? 'check' : 'square'}
              secondary={!data.autoUsageEnabled}
              onPress={() => setAutoUsageEnabled(!data.autoUsageEnabled)}
              style={styles.permissionButton}
              testID="toggle-auto-usage"
            />
            {!usageAccessGranted ? (
              <AppButton
                label="Open usage access"
                icon="external-link"
                secondary
                onPress={openUsageAccess}
                style={styles.permissionButton}
                testID="open-usage-access"
              />
            ) : null}
            <AppButton
              label="Recheck permission"
              icon="refresh-cw"
              secondary
              onPress={() => void refreshUsageAccess()}
              style={styles.permissionButton}
              testID="recheck-usage-access"
            />
            {!data.autoUsageEnabled || !usageAccessGranted ? (
              <BodyText>
                Manual logging in Track keeps working. Nothing is measured
                automatically until you grant access and turn this on.
              </BodyText>
            ) : null}
          </Panel>
        </>
      ) : (
        Platform.OS === 'android' ? (
          <Panel>
            <BodyText>
              Automatic measurement requires a development build with the
              native module. Expo Go cannot read Android usage statistics.
            </BodyText>
          </Panel>
        ) : null
      )}

      <SectionTitle title="Your data" />
      <Panel style={styles.privacyPanel}>
        <Feather name="lock" size={17} color={colors.primary} />
        <View style={{ flex: 1, gap: 7 }}>
          <BodyText>
            Your profile, logs, focus history, coach chat, and automatic usage
            data are saved locally on this device. There is no account or paid
            service. App-level usage history is never sent to the AI coach.
          </BodyText>
          {storageError ? (
            <Text style={[styles.permissionMessage, { color: colors.destructive }]}>
              {storageError}
            </Text>
          ) : null}
        </View>
      </Panel>
      {saveMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            styles.saveMessage,
            { color: saveMessage.includes('saved') ? colors.primary : colors.destructive },
          ]}
        >
          {saveMessage}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  panelTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleButton: { minHeight: 42, paddingHorizontal: 13 },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  fieldTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  timeRow: { flexDirection: 'row', gap: 10 },
  permissionPanel: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 10 },
  permissionIcon: { width: 35, height: 35, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  permissionButton: { minHeight: 40, paddingHorizontal: 13 },
  permissionMessage: { width: '100%', fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
  privacyPanel: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  saveMessage: { fontFamily: 'Inter_500Medium', fontSize: 12, textAlign: 'center', paddingHorizontal: 12 },
});
