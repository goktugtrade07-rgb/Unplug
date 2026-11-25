import React, { useState } from 'react';
import { router } from 'expo-router';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { AppButton, BodyText, Chip, Field, Panel, Screen } from '@/components/Primitives';
import { useColors } from '@/hooks/useColors';
import { ALTERNATIVE_OPTIONS, DISTRACTION_OPTIONS } from '@/types/app';
import type { Profile } from '@/types/app';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';

export default function WelcomeScreen() {
  const colors = useColors();
  const { completeOnboarding } = useApp();
  const [typicalHours, setTypicalHours] = useState('4');
  const [goalHours, setGoalHours] = useState('3');
  const [motivation, setMotivation] = useState('');
  const [distractions, setDistractions] = useState<string[]>([]);
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [error, setError] = useState('');

  function toggle(values: string[], value: string, setValues: (next: string[]) => void) {
    setValues(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  }

  function begin() {
    const typical = Number(typicalHours);
    const goal = Number(goalHours);
    if (!Number.isFinite(typical) || typical < 0.25 || typical > 24) {
      setError('Enter a usual daily amount between 0.25 and 24 hours.');
      return;
    }
    if (!Number.isFinite(goal) || goal < 0.25 || goal > 24) {
      setError('Enter a daily limit between 0.25 and 24 hours.');
      return;
    }
    if (!motivation.trim()) {
      setError('Add one reason you want to make this change.');
      return;
    }
    const profile: Profile = {
      typicalMinutes: Math.round(typical * 60),
      goalMinutes: Math.round(goal * 60),
      distractions,
      alternatives,
      motivation: motivation.trim(),
      focusGoal: 2,
      createdAt: Date.now(),
    };
    completeOnboarding(profile);
    router.replace('/(tabs)');
  }

  return (
    <Screen title="Take back your time" eyebrow="UNPLUG / START HERE" showSettings={false} scroll={false}>
      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={styles.content}
        bottomOffset={60}
      >
        <View style={styles.intro}>
          <Text style={[styles.tagline, { color: colors.primary }]}>Take Back Your Life.</Text>
          <BodyText>
            A few quick details help make your screen-time plan feel like yours. Your answers stay on this device.
          </BodyText>
        </View>

        <Panel>
          <Field
            label="Typical phone time each day"
            hint="A rough estimate is enough."
            value={typicalHours}
            onChangeText={setTypicalHours}
            keyboardType="decimal-pad"
            placeholder="4"
            testID="usual-screen-time"
          />
          <Field
            label="Your daily limit"
            value={goalHours}
            onChangeText={setGoalHours}
            keyboardType="decimal-pad"
            placeholder="3"
            testID="daily-limit"
          />
        </Panel>

        <Panel>
          <Text style={[styles.question, { color: colors.foreground }]}>
            What tends to pull you in?
          </Text>
          <View style={styles.chips}>
            {DISTRACTION_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={option}
                selected={distractions.includes(option)}
                onPress={() => toggle(distractions, option, setDistractions)}
                testID={`distraction-${option}`}
              />
            ))}
          </View>
        </Panel>

        <Panel>
          <Text style={[styles.question, { color: colors.foreground }]}>
            What would you rather make room for?
          </Text>
          <View style={styles.chips}>
            {ALTERNATIVE_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={option}
                selected={alternatives.includes(option)}
                onPress={() => toggle(alternatives, option, setAlternatives)}
                testID={`alternative-${option}`}
              />
            ))}
          </View>
        </Panel>

        <Panel>
          <Field
            label="What is your main reason?"
            hint="For example: more time with family, better sleep, or deeper focus."
            value={motivation}
            onChangeText={setMotivation}
            placeholder="I want to be more present…"
            multiline
            maxLength={140}
            testID="main-motivation"
          />
        </Panel>

        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
        ) : null}
        <AppButton label="Build my plan" icon="arrow-right" onPress={begin} testID="finish-onboarding" />
        <Text style={[styles.footnote, { color: colors.mutedForeground }]}>
          UNPLUG does not read app usage from your phone. You control what gets logged.
        </Text>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, gap: 14 },
  intro: { gap: 9, paddingBottom: 4 },
  tagline: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  question: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
  footnote: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
