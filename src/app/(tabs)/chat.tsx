import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import { ScreenContainer } from '@/components/ui/Primitives';
import {
  appendAIMessage,
  clearConversationMessages,
  getOrCreateDefaultConversation,
  listAIMemory,
  listConversationMessages,
  updateAIMessageActionStatus,
} from '@/database/repositories/aiRepository';
import { ProposedAIAction, executeValidatedAIAction } from '@/services/ai/aiTools';
import { sendCompanionMessage } from '@/services/ai/companionEngine';
import { PersonalContext } from '@/services/ai/prompts';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { AIMessageRecord, CompanionMood } from '@/types';

const SUGGESTED_PROMPTS = [
  'I had two idlis and sambar for breakfast',
  'I drank a little water',
  'How was my food today?',
  'I slept at 12 and woke up at 7',
  'I started my period today',
  'Remind me to take my medicine after dinner',
];

export default function CompanionChatScreen() {
  const { prefill } = useLocalSearchParams<{ prefill?: string }>();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const tasks = useMyAIStore((s) => s.tasks);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const butterflyStage = useMyAIStore((s) => s.butterflyStage);
  const butterflyPoints = useMyAIStore((s) => s.butterflyPoints);

  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AIMessageRecord[]>([]);
  const [memories, setMemories] = useState<string[]>([]);
  const [inputText, setInputText] = useState(() =>
    typeof prefill === 'string' && prefill.trim() ? prefill : ''
  );
  const [isSending, setIsSending] = useState(false);
  const [companionMood, setCompanionMood] = useState<CompanionMood>('idle');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const listRef = useRef<FlatList<AIMessageRecord>>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const conv = await getOrCreateDefaultConversation();
      const [msgs, mems] = await Promise.all([
        listConversationMessages(conv.id, 50),
        listAIMemory(),
      ]);
      if (!active) return;
      setConversationId(conv.id);
      setMessages(msgs);
      setMemories(mems.map((m) => `${m.memoryKey}: ${m.memoryValue}`));
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof prefill === 'string' && prefill.trim()) {
      const id = setTimeout(() => setInputText(prefill), 0);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [prefill]);

  const context = useMemo<PersonalContext>(() => {
    const pendingMeds = medicinesToday.filter(
      (m) => m.effectiveStatus === 'pending' || m.effectiveStatus === 'snoozed'
    );
    const latestSleep = sleepLogs[0] ?? null;
    const latestWeight = weightLogs[0]?.weightKg ?? profile?.currentWeightKg ?? null;
    return {
      userName: profile?.displayName || 'Friend',
      language: profile?.language ?? 'en',
      todayWaterMl,
      hydrationTargetMl: profile?.hydrationTargetMl ?? 2500,
      todayMealsCount: todayMeals.length,
      todayMealsSummary: todayMeals.slice(0, 5).map((m) => m.foodName),
      todayCaloriesEst: todayMeals.reduce((sum, m) => sum + m.caloriesEst, 0),
      pendingMedicinesCount: pendingMeds.length,
      pendingMedicineNames: pendingMeds.map((m) => m.name),
      lastSleepHours: latestSleep ? latestSleep.durationMinutes / 60 : null,
      movementBreaksToday: todayMovement.filter((m) => m.status === 'done').length,
      pendingTasksCount: tasks.filter((t) => !t.isCompleted).length,
      currentWeight: latestWeight,
      recentFoods: todayMeals.slice(0, 5).map((m) => m.foodName),
      memories,
    };
  }, [
    profile,
    todayWaterMl,
    todayMeals,
    medicinesToday,
    sleepLogs,
    todayMovement,
    tasks,
    weightLogs,
    memories,
  ]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || isSending || conversationId === null) return;

    setInputText('');
    setLastFailedPrompt(null);
    setIsSending(true);
    setCompanionMood('thinking');

    try {
      const userMsg = await appendAIMessage({
        conversationId,
        role: 'user',
        content: text,
      });
      setMessages((prev) => [...prev, userMsg]);

      const history = messages.slice(-10).map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content,
      }));

      const turn = await sendCompanionMessage({
        userMessage: text,
        history,
        context,
        aiCloudEnabled: profile?.aiCloudEnabled ?? false,
        model: profile?.aiModel,
      });

      let actionStatus: AIMessageRecord['actionStatus'] = 'none';
      let replyText = turn.replyText;

      if (turn.proposedAction) {
        if (!turn.proposedAction.needsConfirmation && turn.proposedAction.confidence === 'high') {
          const execRes = await executeValidatedAIAction(turn.proposedAction);
          actionStatus = execRes.executed ? 'executed' : 'none';
          if (execRes.executed) {
            setCompanionMood('happy');
          }
        } else {
          actionStatus = 'pending_confirmation';
          setCompanionMood('talking');
        }
      } else {
        setCompanionMood('talking');
      }

      if (turn.error) {
        replyText = `${replyText}\n(${turn.error})`;
      }

      const assistantMsg = await appendAIMessage({
        conversationId,
        role: 'assistant',
        content: replyText,
        intent: turn.intent,
        actionPayload: turn.proposedAction ? JSON.stringify(turn.proposedAction) : null,
        actionStatus,
        isOffline: turn.isOffline,
      });
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setLastFailedPrompt(text);
      setCompanionMood('encouraging');
    } finally {
      setIsSending(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
      setTimeout(() => setCompanionMood('idle'), 2600);
    }
  };

  const handleConfirmAction = async (msg: AIMessageRecord) => {
    if (!msg.actionPayload || conversationId === null) return;
    try {
      const action = JSON.parse(msg.actionPayload) as ProposedAIAction;
      const result = await executeValidatedAIAction(action);
      await updateAIMessageActionStatus(msg.id, result.executed ? 'confirmed' : 'cancelled');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, actionStatus: result.executed ? 'confirmed' : 'cancelled' }
            : m
        )
      );
      setCompanionMood(result.executed ? 'celebrating' : 'encouraging');
      const confirmNote = await appendAIMessage({
        conversationId,
        role: 'assistant',
        content: result.resultSummary,
        isOffline: true,
      });
      setMessages((prev) => [...prev, confirmNote]);
      setTimeout(() => setCompanionMood('idle'), 2600);
    } catch {
      // ignore malformed payload
    }
  };

  const handleCancelAction = async (msg: AIMessageRecord) => {
    await updateAIMessageActionStatus(msg.id, 'cancelled');
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, actionStatus: 'cancelled' } : m))
    );
  };

  const handleClearChat = async () => {
    if (conversationId === null) return;
    await clearConversationMessages(conversationId);
    setMessages([]);
  };

  return (
    <ScreenContainer scroll={false} contentStyle={styles.screenWrap}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        {/* Top Companion Header */}
        <View style={[styles.topBar, { borderBottomColor: c.borderSubtle }]}>
          <ButterflyCompanion
            stage={butterflyStage}
            points={butterflyPoints}
            mood={companionMood}
            size={48}
            compact
            reducedMotion={profile?.reducedMotion ?? false}
          />
          <View style={styles.topText}>
            <Text style={[styles.topTitle, { color: c.text }]}>MyAI Companion</Text>
            <Text style={[styles.topSub, { color: c.textMuted }]}>
              {profile?.aiCloudEnabled ? `Cloud (${profile.aiModel})` : 'Private Offline Mode'}
            </Text>
          </View>
          {messages.length > 0 ? (
            <Pressable
              onPress={() => {
                handleClearChat().catch(() => {});
              }}
              accessibilityLabel="Clear conversation history"
              style={[styles.clearBtn, { backgroundColor: c.surfaceTint }]}
            >
              <Ionicons name="trash-outline" size={16} color={c.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Messages List */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: c.text }]}>
                Talk to me naturally, {profile?.displayName || 'Friend'}
              </Text>
              <Text style={[styles.emptySub, { color: c.textSecondary }]}>
                Log meals, sips of water, sleep, medicines, or ask how your day is going.
              </Text>
              <View style={styles.suggestionsWrap}>
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => {
                      handleSend(prompt).catch(() => {});
                    }}
                    style={[
                      styles.suggestionChip,
                      { backgroundColor: c.surface, borderColor: c.border },
                    ]}
                  >
                    <Text style={[styles.suggestionText, { color: c.text }]}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const isUser = item.role === 'user';
            let actionObj: ProposedAIAction | null = null;
            if (item.actionPayload) {
              try {
                actionObj = JSON.parse(item.actionPayload) as ProposedAIAction;
              } catch {
                actionObj = null;
              }
            }

            return (
              <View
                style={[
                  styles.bubbleWrap,
                  isUser ? styles.bubbleRight : styles.bubbleLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isUser ? c.primary : c.surface,
                      borderColor: isUser ? c.primary : c.border,
                    },
                  ]}
                >
                  <Text style={[styles.bubbleText, { color: isUser ? c.primaryText : c.text }]}>
                    {item.content}
                  </Text>
                  {!isUser && item.isOffline ? (
                    <Text style={[styles.modeTag, { color: c.textMuted }]}>Offline</Text>
                  ) : null}
                </View>

                {actionObj && item.actionStatus === 'pending_confirmation' ? (
                  <View
                    style={[
                      styles.confirmCard,
                      { backgroundColor: c.surfaceElevated, borderColor: c.border },
                    ]}
                  >
                    <Text style={[styles.confirmTitle, { color: c.text }]}>
                      {actionObj.summaryLabel}
                    </Text>
                    <View style={styles.confirmBtns}>
                      <Pressable
                        onPress={() => {
                          handleConfirmAction(item).catch(() => {});
                        }}
                        style={[styles.confirmBtn, { backgroundColor: c.primary }]}
                      >
                        <Text style={[styles.confirmBtnText, { color: c.primaryText }]}>
                          Confirm & Save
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          handleCancelAction(item).catch(() => {});
                        }}
                        style={[styles.cancelBtn, { backgroundColor: c.surfaceTint }]}
                      >
                        <Text style={[styles.cancelBtnText, { color: c.textSecondary }]}>
                          Cancel
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                {item.actionStatus === 'confirmed' || item.actionStatus === 'executed' ? (
                  <Text style={[styles.savedBadge, { color: c.success }]}>✓ Saved to your log</Text>
                ) : null}
              </View>
            );
          }}
        />

        {lastFailedPrompt ? (
          <Pressable
            onPress={() => {
              handleSend(lastFailedPrompt).catch(() => {});
            }}
            style={[styles.retryBar, { backgroundColor: c.warningSoft }]}
          >
            <Text style={[styles.retryText, { color: c.text }]}>
              Message did not finish. Tap to retry.
            </Text>
          </Pressable>
        ) : null}

        {/* Composer */}
        <View style={[styles.composer, { backgroundColor: c.surface, borderColor: c.border }]}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type how your day is going..."
            placeholderTextColor={c.textMuted}
            style={[styles.input, { color: c.text }]}
            multiline
            maxLength={500}
          />
          <Pressable
            onPress={() => {
              handleSend().catch(() => {});
            }}
            disabled={isSending || !inputText.trim()}
            style={[
              styles.sendBtn,
              {
                backgroundColor: inputText.trim() ? c.primary : c.surfaceTint,
              },
            ]}
          >
            {isSending ? (
              <ActivityIndicator size="small" color={c.primaryText} />
            ) : (
              <Ionicons
                name="send"
                size={18}
                color={inputText.trim() ? c.primaryText : c.textMuted}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenWrap: {
    flex: 1,
    paddingBottom: 90,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  topText: {
    flex: 1,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  topSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  clearBtn: {
    padding: 8,
    borderRadius: 999,
  },
  listContent: {
    paddingVertical: 14,
    gap: 10,
    flexGrow: 1,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 12,
  },
  suggestionsWrap: {
    width: '100%',
    gap: 8,
    marginTop: 8,
  },
  suggestionChip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  suggestionText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  bubbleWrap: {
    gap: 6,
    maxWidth: '86%',
  },
  bubbleLeft: {
    alignSelf: 'flex-start',
  },
  bubbleRight: {
    alignSelf: 'flex-end',
  },
  bubble: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '600',
  },
  modeTag: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  confirmCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  confirmTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  savedBadge: {
    fontSize: 11.5,
    fontWeight: '800',
    marginLeft: 4,
  },
  retryBar: {
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    alignItems: 'center',
  },
  retryText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    fontSize: 14.5,
    paddingVertical: 6,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
