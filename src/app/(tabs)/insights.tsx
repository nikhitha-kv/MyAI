import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import {
  AmbientFloatingOrbs,
  AnimatedEntrance,
  GradientSurface,
} from '@/components/ui/AnimatedPrimitives';
import {
  Card,
  Chip,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import {
  ON_DEMAND_QUESTIONS,
  answerPersonalQuestion,
  generateDeterministicInsights,
} from '@/features/insights/insightEngine';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { formatDisplayTime } from '@/utils/date';

export default function InsightsScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayKey = useMyAIStore((s) => s.todayKey);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const yesterdayWaterMl = useMyAIStore((s) => s.yesterdayWaterMl);
  const weeklyHydration = useMyAIStore((s) => s.weeklyHydration);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const weekMeals = useMyAIStore((s) => s.weekMeals);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const medicineHistory = useMyAIStore((s) => s.medicineHistory);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const tasks = useMyAIStore((s) => s.tasks);
  const butterflyStage = useMyAIStore((s) => s.butterflyStage);
  const butterflyPoints = useMyAIStore((s) => s.butterflyPoints);

  const [selectedQuestion, setSelectedQuestion] = useState<string>(ON_DEMAND_QUESTIONS[0]);
  const [customQuery, setCustomQuery] = useState('');

  const insights = useMemo(() => {
    if (!profile) return [];
    return generateDeterministicInsights({
      profile,
      todayKey,
      todayWaterMl,
      yesterdayWaterMl,
      todayMeals,
      weekMeals,
      weightLogs,
      medicinesToday,
      medicineHistoryCount: medicineHistory.length,
      sleepLogs,
      todayMovement,
      habitsToday,
      tasks,
    });
  }, [
    profile,
    todayKey,
    todayWaterMl,
    yesterdayWaterMl,
    todayMeals,
    weekMeals,
    weightLogs,
    medicinesToday,
    medicineHistory.length,
    sleepLogs,
    todayMovement,
    habitsToday,
    tasks,
  ]);

  const answerText = useMemo(() => {
    if (!profile) return '';
    const weeklyWaterTotalMl = weeklyHydration.reduce((acc, d) => acc + d.totalMl, 0);
    const weeklyWaterDaysLogged = weeklyHydration.filter((d) => d.totalMl > 0).length;
    const medicineHistorySummary = medicineHistory.map(
      (h) =>
        `• ${h.dateKey} ${formatDisplayTime(h.scheduledTime)} — ${
          profile.lockScreenPrivacy ? 'Medicine' : h.medicineName
        }: ${h.status}`
    );

    return answerPersonalQuestion(selectedQuestion, {
      profile,
      todayKey,
      todayWaterMl,
      yesterdayWaterMl,
      todayMeals,
      weekMeals,
      weightLogs,
      medicinesToday,
      medicineHistoryCount: medicineHistory.length,
      sleepLogs,
      todayMovement,
      habitsToday,
      tasks,
      weeklyWaterTotalMl,
      weeklyWaterDaysLogged,
      medicineHistorySummary,
    });
  }, [
    selectedQuestion,
    profile,
    todayKey,
    todayWaterMl,
    yesterdayWaterMl,
    weeklyHydration,
    todayMeals,
    weekMeals,
    weightLogs,
    medicinesToday,
    medicineHistory,
    sleepLogs,
    todayMovement,
    habitsToday,
    tasks,
  ]);

  const handleAskCustom = () => {
    const trimmed = customQuery.trim();
    if (!trimmed) return;
    setSelectedQuestion(trimmed);
  };

  if (!profile) return null;

  return (
    <ScreenContainer>
      <SectionTitle
        title="Personal Insights"
        subtitle="Grounded strictly in your local MyAI logs — no cloud AI needed"
      />

      {profile.gamificationEnabled && (
        <AnimatedEntrance index={0}>
          <GradientSurface
            startColor={c.surfaceElevated}
            endColor={c.primarySoft}
            borderColor={c.border}
          >
            <AmbientFloatingOrbs />
            <ButterflyCompanion
              stage={butterflyStage}
              points={butterflyPoints}
              size={92}
            />
          </GradientSurface>
        </AnimatedEntrance>
      )}

      <Card>
        <SectionTitle title="Today's Observations" subtitle="Deterministic & non-judgmental" />
        <View style={styles.insightList}>
          {insights.map((item) => (
            <View
              key={item.id}
              style={[
                styles.insightRow,
                {
                  backgroundColor:
                    item.tone === 'positive' ? c.primarySoft : c.surfaceElevated,
                  borderColor: c.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.insightMsg, { color: c.text }]}>{item.message}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle
          title="Ask About Your Data"
          subtitle="Tap a prompt or type your question"
        />
        <View style={styles.qChips}>
          {ON_DEMAND_QUESTIONS.map((q) => (
            <Chip
              key={q}
              label={q}
              selected={selectedQuestion === q}
              onPress={() => setSelectedQuestion(q)}
            />
          ))}
        </View>

        <View style={styles.customAskRow}>
          <View style={styles.customInputFlex}>
            <ThemedInput
              placeholder="Ask about food, water, tasks, weight, medicine..."
              value={customQuery}
              onChangeText={setCustomQuery}
              onSubmitEditing={handleAskCustom}
            />
          </View>
          <PrimaryButton label="Ask" compact onPress={handleAskCustom} />
        </View>

        <View style={[styles.answerBox, { backgroundColor: c.backgroundSecondary, borderColor: c.border }]}>
          <Text style={[styles.answerQ, { color: c.primary }]}>{selectedQuestion}</Text>
          <Text style={[styles.answerBody, { color: c.text }]}>{answerText}</Text>
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  companionWrap: {
    gap: 6,
  },
  pointsCaption: {
    fontSize: 12,
    textAlign: 'center',
  },
  insightList: {
    gap: 8,
    marginTop: 10,
  },
  insightRow: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  insightMsg: {
    fontSize: 14,
    lineHeight: 20,
  },
  qChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  customAskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  customInputFlex: {
    flex: 1,
  },
  answerBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  answerQ: {
    fontSize: 13,
    fontWeight: '700',
  },
  answerBody: {
    fontSize: 14,
    lineHeight: 21,
  },
});
