import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import { AnimatedEntrance, BouncyPressable } from '@/components/ui/AnimatedPrimitives';
import { Card, ScreenContainer } from '@/components/ui/Primitives';
import { getTranslations } from '@/localization/translations';
import { generateHomeCompanionGreeting } from '@/services/ai/companionEngine';
import { PersonalContext } from '@/services/ai/prompts';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { formatDisplayDate, toDateKey } from '@/utils/date';

export default function AIHomeScreen() {
  const router = useRouter();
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
  const logWater = useMyAIStore((s) => s.logWater);
  const actOnMedicine = useMyAIStore((s) => s.actOnMedicine);
  const logMovementBreak = useMyAIStore((s) => s.logMovementBreak);

  const [quickStatusNote, setQuickStatusNote] = useState<string | null>(null);

  const language = profile?.language ?? 'en';
  const t = getTranslations(language);
  const name = profile?.displayName || 'Friend';
  const hydrationTargetMl = profile?.hydrationTargetMl ?? 2500;

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12
      ? t.greetings.morning
      : hour < 17
        ? t.greetings.afternoon
        : hour < 21
          ? t.greetings.evening
          : t.greetings.night;

  const pendingMedicines = useMemo(
    () =>
      medicinesToday.filter(
        (m) => m.effectiveStatus === 'pending' || m.effectiveStatus === 'snoozed'
      ),
    [medicinesToday]
  );

  const pendingTasksCount = useMemo(
    () => tasks.filter((task) => !task.isCompleted).length,
    [tasks]
  );

  const context = useMemo<PersonalContext>(() => {
    const latestSleep = sleepLogs[0] ?? null;
    const latestWeight = weightLogs[0]?.weightKg ?? profile?.currentWeightKg ?? null;
    return {
      userName: name,
      language,
      todayWaterMl,
      hydrationTargetMl,
      todayMealsCount: todayMeals.length,
      todayMealsSummary: todayMeals.slice(0, 4).map((m) => m.foodName),
      todayCaloriesEst: todayMeals.reduce((sum, m) => sum + m.caloriesEst, 0),
      pendingMedicinesCount: pendingMedicines.length,
      pendingMedicineNames: pendingMedicines.map((m) => m.name),
      lastSleepHours: latestSleep ? latestSleep.durationMinutes / 60 : null,
      movementBreaksToday: todayMovement.filter((m) => m.status === 'done').length,
      pendingTasksCount,
      currentWeight: latestWeight,
      recentFoods: todayMeals.slice(0, 5).map((m) => m.foodName),
      memories: [],
    };
  }, [
    name,
    language,
    todayWaterMl,
    hydrationTargetMl,
    todayMeals,
    pendingMedicines,
    sleepLogs,
    todayMovement,
    pendingTasksCount,
    weightLogs,
    profile?.currentWeightKg,
  ]);

  const greetingData = useMemo(() => generateHomeCompanionGreeting(context), [context]);

  const handleQuickReply = async (reply: string) => {
    const lower = reply.toLowerCase();
    if (lower.includes('log 100 ml')) {
      await logWater(100);
      setQuickStatusNote('Logged 100 ml of water! 💧');
      return;
    }
    if (lower === 'log water') {
      router.push('/modules/water');
      return;
    }
    if (lower === 'yes, taken' && pendingMedicines[0]) {
      await actOnMedicine(pendingMedicines[0].id, 'taken');
      setQuickStatusNote(`Marked ${pendingMedicines[0].name} as Taken ✓`);
      return;
    }
    if (lower === 'snooze 15 min' && pendingMedicines[0]) {
      await actOnMedicine(pendingMedicines[0].id, 'snoozed');
      setQuickStatusNote(`Snoozed ${pendingMedicines[0].name} for 15 min.`);
      return;
    }
    if (lower === 'open medicines') {
      router.push('/modules/medicine');
      return;
    }
    if (lower === 'done, i moved!') {
      await logMovementBreak('done', 3, 'Short walk');
      setQuickStatusNote('Movement break logged! Nice reset 🦋');
      return;
    }
    if (lower === 'open movement') {
      router.push('/modules/movement');
      return;
    }
    if (lower.includes('lunch') || lower.includes('breakfast') || lower.includes('meal') || lower.includes('tea')) {
      router.push({ pathname: '/(tabs)/chat', params: { prefill: reply } });
      return;
    }
    if (lower.includes('sleep')) {
      router.push('/modules/sleep');
      return;
    }
    if (lower.includes('review my day')) {
      router.push('/(tabs)/myday');
      return;
    }
    if (lower === 'not yet' || lower === "i'll have it soon" || lower === 'skip for now' || lower === "i'm good for now" || lower === 'remind me later') {
      setQuickStatusNote('No pressure at all — take your time.');
      return;
    }
    router.push({ pathname: '/(tabs)/chat', params: { prefill: reply } });
  };

  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(1, hydrationTargetMl)) * 100));

  return (
    <ScreenContainer>
      {/* Header Greeting */}
      <AnimatedEntrance index={0}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.dateText, { color: c.textMuted }]}>{formatDisplayDate(toDateKey())}</Text>
            <Text style={[styles.greetingTitle, { color: c.text }]}>
              {timeGreeting}, {name}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/chat')}
            accessibilityRole="button"
            accessibilityLabel="Open AI companion chat"
            style={[styles.chatPill, { backgroundColor: c.primarySoft, borderColor: c.border }]}
          >
            <Ionicons name="sparkles" size={16} color={c.primary} />
            <Text style={[styles.chatPillText, { color: c.primary }]}>Talk</Text>
          </Pressable>
        </View>
      </AnimatedEntrance>

      {/* AI Companion Conversation Hero */}
      <AnimatedEntrance index={1}>
        <Card style={[styles.heroCard, { backgroundColor: c.glass, borderColor: c.border }]}>
          <View style={styles.companionCenter}>
            <ButterflyCompanion
              stage={butterflyStage}
              points={butterflyPoints}
              mood={greetingData.mood}
              size={112}
              compact
              reducedMotion={profile?.reducedMotion ?? false}
            />
          </View>

          <Text style={[styles.companionMessage, { color: c.text }]}>
            {quickStatusNote ?? greetingData.message}
          </Text>

          <View style={styles.quickReplyRow}>
            {greetingData.quickReplies.map((reply) => (
              <BouncyPressable
                key={reply}
                onPress={() => {
                  handleQuickReply(reply).catch(() => {});
                }}
                style={[
                  styles.quickReplyChip,
                  { backgroundColor: c.primarySoft, borderColor: c.border },
                ]}
              >
                <Text style={[styles.quickReplyText, { color: c.primary }]}>{reply}</Text>
              </BouncyPressable>
            ))}
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/chat')}
            style={[styles.askBar, { backgroundColor: c.surfaceTint, borderColor: c.borderSubtle }]}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={c.textMuted} />
            <Text style={[styles.askBarText, { color: c.textMuted }]}>
              Tell MyAI anything... (&quot;I had 2 idlis&quot;, &quot;Just drank water&quot;)
            </Text>
            <Ionicons name="arrow-forward-circle" size={22} color={c.primary} />
          </Pressable>
        </Card>
      </AnimatedEntrance>

      {/* Compact Daily Rhythm Summary */}
      <AnimatedEntrance index={2}>
        <Card style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Today&apos;s Rhythm</Text>
            <Pressable onPress={() => router.push('/(tabs)/myday')}>
              <Text style={[styles.linkText, { color: c.primary }]}>Open My Day →</Text>
            </Pressable>
          </View>
          <View style={styles.metricsRow}>
            <View style={[styles.metricPill, { backgroundColor: c.waterSoft }]}>
              <Ionicons name="water" size={16} color={c.water} />
              <Text style={[styles.metricValue, { color: c.text }]}>{waterPct}%</Text>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>
                {todayWaterMl} ml
              </Text>
            </View>
            <View style={[styles.metricPill, { backgroundColor: c.foodSoft }]}>
              <Ionicons name="restaurant" size={16} color={c.food} />
              <Text style={[styles.metricValue, { color: c.text }]}>{todayMeals.length}</Text>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>Meals</Text>
            </View>
            <View style={[styles.metricPill, { backgroundColor: c.medicineSoft }]}>
              <Ionicons name="medkit" size={16} color={c.medicine} />
              <Text style={[styles.metricValue, { color: c.text }]}>
                {pendingMedicines.length}
              </Text>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>Meds left</Text>
            </View>
            <View style={[styles.metricPill, { backgroundColor: c.successSoft }]}>
              <Ionicons name="checkbox" size={16} color={c.success} />
              <Text style={[styles.metricValue, { color: c.text }]}>{pendingTasksCount}</Text>
              <Text style={[styles.metricLabel, { color: c.textSecondary }]}>Tasks</Text>
            </View>
          </View>
        </Card>
      </AnimatedEntrance>

      {/* Four Contextual Quick Actions */}
      <AnimatedEntrance index={3}>
        <Text style={[styles.quickSectionLabel, { color: c.textSecondary }]}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          <BouncyPressable
            onPress={() => router.push('/modules/water')}
            style={[styles.quickTile, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: c.waterSoft }]}>
              <Ionicons name="water" size={20} color={c.water} />
            </View>
            <Text style={[styles.tileTitle, { color: c.text }]}>Water</Text>
            <Text style={[styles.tileSub, { color: c.textMuted }]}>15 ml – 250 ml</Text>
          </BouncyPressable>

          <BouncyPressable
            onPress={() => router.push('/modules/food')}
            style={[styles.quickTile, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: c.foodSoft }]}>
              <Ionicons name="restaurant" size={20} color={c.food} />
            </View>
            <Text style={[styles.tileTitle, { color: c.text }]}>Food</Text>
            <Text style={[styles.tileSub, { color: c.textMuted }]}>Indian meals</Text>
          </BouncyPressable>

          <BouncyPressable
            onPress={() => router.push('/modules/medicine')}
            style={[styles.quickTile, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: c.medicineSoft }]}>
              <Ionicons name="medkit" size={20} color={c.medicine} />
            </View>
            <Text style={[styles.tileTitle, { color: c.text }]}>Medicine</Text>
            <Text style={[styles.tileSub, { color: c.textMuted }]}>
              {pendingMedicines.length > 0 ? `${pendingMedicines.length} pending` : 'All caught up'}
            </Text>
          </BouncyPressable>

          <BouncyPressable
            onPress={() => router.push('/modules/tasks')}
            style={[styles.quickTile, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: c.primarySoft }]}>
              <Ionicons name="checkbox" size={20} color={c.primary} />
            </View>
            <Text style={[styles.tileTitle, { color: c.text }]}>Tasks</Text>
            <Text style={[styles.tileSub, { color: c.textMuted }]}>
              {pendingTasksCount} for today
            </Text>
          </BouncyPressable>
        </View>
      </AnimatedEntrance>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  dateText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  greetingTitle: {
    fontSize: 25,
    fontWeight: '800',
  },
  chatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chatPillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  heroCard: {
    padding: 18,
    gap: 14,
    marginBottom: 14,
  },
  companionCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  companionMessage: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  quickReplyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  quickReplyChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickReplyText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  askBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 2,
  },
  askBarText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  summaryCard: {
    padding: 16,
    gap: 12,
    marginBottom: 14,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricPill: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickSectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
    marginLeft: 2,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickTile: {
    width: '48.4%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  tileSub: {
    fontSize: 12,
    fontWeight: '600',
  },
});
