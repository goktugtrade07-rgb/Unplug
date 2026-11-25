import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Feather } from '@expo/vector-icons';
import { AppButton, BodyText, Chip, Panel, Screen } from '@/components/Primitives';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { dailyInsight } from '@/lib/coach';
import type { CoachMessage } from '@/types/app';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const prompts = ['Help me focus', 'Why do I scroll?', 'How is my week?'];

export default function CoachScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, now, todayMinutes, sendCoachMessage } = useApp();
  const [draft, setDraft] = useState('');
  const [showValidation, setShowValidation] = useState(false);
  const messages = useMemo(() => [...data.messages].reverse(), [data.messages]);

  function send(text = draft) {
    if (!text.trim()) {
      setShowValidation(true);
      return;
    }
    sendCoachMessage(text);
    setDraft('');
    setShowValidation(false);
    Keyboard.dismiss();
  }

  return (
    <Screen title="Life coach" eyebrow="COACH / REFLECT" scroll={false}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <View style={styles.topContent}>
          <Panel style={styles.insightPanel}>
            <View style={[styles.coachIcon, { backgroundColor: colors.accent }]}>
              <Feather name="message-circle" size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.panelTitle, { color: colors.foreground }]}>
                A thought for you
              </Text>
              <BodyText>{dailyInsight(data, todayMinutes, now)}</BodyText>
            </View>
          </Panel>
          {data.messages.length === 0 ? (
            <View style={styles.promptRow}>
              {prompts.map((prompt) => (
                <Chip
                  key={prompt}
                  label={prompt}
                  onPress={() => send(prompt)}
                  testID={`coach-prompt-${prompt}`}
                />
              ))}
            </View>
          ) : null}
        </View>

        <FlatList
          inverted
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          style={styles.messageList}
          contentContainerStyle={[
            styles.messageContent,
            messages.length === 0 && styles.emptyMessages,
          ]}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!!messages.length}
          ListEmptyComponent={
            <View style={styles.emptyCoach}>
              <Feather name="compass" size={22} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Start with what is on your mind
              </Text>
              <BodyText>
                This coach uses your on-device goals and logs to offer practical, rule-based ideas. It is not a remote AI service.
              </BodyText>
            </View>
          }
        />

        <View
          style={[
            styles.composerWrap,
            { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 8 },
          ]}
        >
          {showValidation ? (
            <Text style={[styles.validation, { color: colors.destructive }]}>
              Write a short message first.
            </Text>
          ) : null}
          <View
            style={[
              styles.composer,
              { borderColor: colors.border, backgroundColor: colors.card },
            ]}
          >
            <TextInput
              testID="coach-message"
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                if (value.trim()) setShowValidation(false);
              }}
              onSubmitEditing={() => send()}
              placeholder="Ask about your habits…"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="send"
              blurOnSubmit={false}
              maxLength={280}
              style={[styles.composerInput, { color: colors.foreground }]}
              accessibilityLabel="Message the life coach"
            />
            <Pressable
              testID="send-coach-message"
              accessibilityRole="button"
              accessibilityLabel="Send message"
              onPress={() => send()}
              style={({ pressed }) => [
                styles.sendButton,
                { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="arrow-up" size={18} color={colors.primaryForeground} />
            </Pressable>
          </View>
          <Text style={[styles.localNote, { color: colors.mutedForeground }]}>
            Your chat stays on this device.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function MessageBubble({ message }: { message: CoachMessage }) {
  const colors = useColors();
  const isYou = message.role === 'you';
  return (
    <View style={[styles.bubbleRow, isYou && styles.bubbleRowYou]}>
      {!isYou ? (
        <View style={[styles.smallCoachIcon, { backgroundColor: colors.accent }]}>
          <Feather name="sun" size={13} color={colors.primary} />
        </View>
      ) : null}
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isYou ? colors.accent : colors.card,
            borderColor: isYou ? colors.accent : colors.border,
          },
        ]}
      >
        <Text style={[styles.bubbleText, { color: colors.foreground }]}>
          {message.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, minHeight: 0 },
  topContent: { paddingHorizontal: 20, gap: 10, paddingBottom: 8 },
  insightPanel: { flexDirection: 'row', gap: 11, padding: 14 },
  coachIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  panelTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  promptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  messageList: { flex: 1, minHeight: 0 },
  messageContent: { paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  emptyMessages: { flexGrow: 1, justifyContent: 'flex-end' },
  emptyCoach: { alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 24 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, textAlign: 'center' },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bubbleRowYou: { justifyContent: 'flex-end' },
  smallCoachIcon: { width: 25, height: 25, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  bubble: { maxWidth: '84%', borderRadius: 18, borderWidth: 1, paddingVertical: 11, paddingHorizontal: 14 },
  bubbleText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20 },
  composerWrap: { paddingHorizontal: 18, paddingTop: 10, gap: 7 },
  validation: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  composer: { borderWidth: 1, borderRadius: 19, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  composerInput: { flex: 1, minHeight: 42, maxHeight: 90, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 14 },
  sendButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  localNote: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 9 },
});
