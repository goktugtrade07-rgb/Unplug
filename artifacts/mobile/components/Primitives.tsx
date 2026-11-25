import React, { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

type IconName = keyof typeof Feather.glyphMap;

export function Screen({
  title,
  eyebrow,
  children,
  scroll = true,
  showSettings = true,
  showBack = false,
}: PropsWithChildren<{
  title: string;
  eyebrow?: string;
  scroll?: boolean;
  showSettings?: boolean;
  showBack?: boolean;
}>) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === 'web' ? 67 : insets.top;
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.screenContent,
        {
          paddingBottom: (Platform.OS === 'web' ? 34 : insets.bottom) + 112,
        },
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fixedBody}>{children}</View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.screenHeader, { paddingTop: topPadding + 10 }]}>
        <View style={styles.headerText}>
          {eyebrow ? (
            <Text style={[styles.eyebrow, { color: colors.primary }]}>
              {eyebrow.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.screenTitle, { color: colors.foreground }]}>
            {title}
          </Text>
        </View>
        {showBack ? (
          <Pressable
            testID="screen-back"
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.headerIcon,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.66 : 1,
              },
            ]}
          >
            <Feather name="arrow-left" size={18} color={colors.foreground} />
          </Pressable>
        ) : showSettings ? (
          <Pressable
            testID="open-settings"
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [
              styles.headerIcon,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.66 : 1,
              },
            ]}
          >
            <Feather name="sliders" size={18} color={colors.foreground} />
          </Pressable>
        ) : null}
      </View>
      {body}
    </View>
  );
}

export function Panel({
  children,
  style,
}: PropsWithChildren<{ style?: object }>) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function AppButton({
  label,
  icon,
  onPress,
  secondary = false,
  disabled = false,
  testID,
  style,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: object;
}) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: secondary ? colors.secondary : colors.primary,
          borderColor: secondary ? colors.border : colors.primary,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon ? (
        <Feather
          name={icon}
          size={16}
          color={secondary ? colors.foreground : colors.primaryForeground}
        />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          { color: secondary ? colors.foreground : colors.primaryForeground },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  destructive = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.55 : 1 }]}
    >
      <Feather
        name={icon}
        size={18}
        color={destructive ? colors.destructive : colors.mutedForeground}
      />
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.accent : colors.secondary,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? colors.accentForeground : colors.secondaryForeground },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.mutedForeground}
        style={[
          styles.input,
          {
            color: colors.foreground,
            backgroundColor: colors.secondary,
            borderColor: colors.input,
          },
          props.style,
        ]}
      />
      {hint ? (
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {action}
    </View>
  );
}

export function BodyText({ children }: PropsWithChildren) {
  const colors = useColors();
  return (
    <Text style={[styles.bodyText, { color: colors.mutedForeground }]}>
      {children}
    </Text>
  );
}

export function ProgressRing({
  size,
  progress,
  children,
  strokeWidth = 10,
}: PropsWithChildren<{
  size: number;
  progress: number;
  strokeWidth?: number;
}>) {
  const colors = useColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeProgress = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.secondary}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - safeProgress)}
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function Metric({
  label,
  value,
  footnote,
  icon,
}: {
  label: string;
  value: string;
  footnote?: string;
  icon: IconName;
}) {
  const colors = useColors();
  return (
    <Panel style={styles.metric}>
      <View style={styles.metricTop}>
        <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
          {label}
        </Text>
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <Text style={[styles.metricValue, { color: colors.foreground }]}>{value}</Text>
      {footnote ? (
        <Text style={[styles.metricFootnote, { color: colors.mutedForeground }]}>
          {footnote}
        </Text>
      ) : null}
    </Panel>
  );
}

export function LoadingScreen() {
  const colors = useColors();
  return (
    <View style={[styles.loading, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.primary} />
      <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
        Getting your day ready
      </Text>
    </View>
  );
}

export function NoticeOverlay({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  if (!message) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Dismiss message"
      onPress={onDismiss}
      style={[
        styles.notice,
        {
          top: (Platform.OS === 'web' ? 67 : insets.top) + 10,
          backgroundColor: colors.accent,
          borderColor: colors.border,
        },
      ]}
    >
      <Feather name="bell" size={17} color={colors.primary} />
      <Text style={[styles.noticeText, { color: colors.foreground }]} numberOfLines={3}>
        {message}
      </Text>
      <Feather name="x" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

export function Row({ children }: PropsWithChildren) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenHeader: {
    paddingHorizontal: 22,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: { flex: 1, gap: 5 },
  eyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 1.8 },
  screenTitle: { fontFamily: 'Inter_700Bold', fontSize: 27, letterSpacing: -0.8 },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenContent: { paddingHorizontal: 20, gap: 16 },
  fixedBody: { flex: 1, minHeight: 0 },
  panel: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    gap: 12,
  },
  button: {
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 18,
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    borderWidth: 1,
    borderRadius: 50,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  field: { gap: 7 },
  fieldLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 17, letterSpacing: -0.2 },
  bodyText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20 },
  metric: { flex: 1, minWidth: '46%', padding: 15, gap: 7 },
  metricTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metricLabel: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  metricValue: { fontFamily: 'Inter_700Bold', fontSize: 19, letterSpacing: -0.5 },
  metricFootnote: { fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  notice: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
    minHeight: 60,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  noticeText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
