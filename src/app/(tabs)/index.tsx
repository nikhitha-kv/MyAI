import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import { MyAILogo } from '@/components/brand/MyAILogo';
import { ProgressRing } from '@/components/charts/SvgCharts';
import {
  Card,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
} from '@/components/ui/Primitives';
import { generateDeterministicInsights } from '@/features/insights/insightEngine';
import { getTranslations } from '@/localization/translations';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { DashboardSectionConfig, DashboardSectionId } from '@/types';
import { calculateWeightProgress, sumMealMacros } from '@/utils/calculations';
import { formatDisplayDate, formatDisplayTime, getGreetingBucket } from '@/utils/date';

const SECTION_LABELS: Record<DashboardSectionId, string> = {
  progress: 'Daily Rhythm & Companion',
  quick_actions: 'Four Quick Actions',
  schedule: "Today's Schedule",
  food_hydration: 'Food & Hydration Summary',
  weight_journey: 'Weight Journey',
  habits_movement: 'Habits & Movement',
  insight: 'Personal Insight',
};

export default function DashboardScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayKey = useMyAIStore((s) => s.todayKey);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const yesterdayWaterMl = useMyAIStore((s) => s.yesterdayWaterMl);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const weekMeals = useMyAIStore((s) => s.weekMeals);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const medicineHistory = useMyAIStore((s) => s.medicineHistory);
  const todaySleep = useMyAIStore((s) => s.todaySleep);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const tasks = useMyAIStore((s) => s.tasks);
  const dailyRhythmScore = useMyAIStore((s) => s.dailyRhythmScore);
  const butterflyStage = useMyAIStore((s) => s.butterflyStage);

  const logWater = useMyAIStore((s) => s.logWater);
  const toggleTaskItem = useMyAIStore((s) => s.toggleTaskItem);
  const toggleHabit = useMyAIStore((s) => s.toggleHabit);
  const updateProfile = useMyAIStore((s) => s.updateProfile);

  const [customizeOpen, setCustomizeOpen] = useState(false);

  const t = getTranslations(profile?.language ?? 'tanglish');
  const greetingBucket = getGreetingBucket();
  const greetingWord = t.greetings[greetingBucket];

  const macros = useMemo(() => sumMealMacros(todayMeals), [todayMeals]);

  const weightSummary = useMemo(() => {
    if (!profile) return null;
    return calculateWeightProgress({
      startingWeightKg: profile.startingWeightKg,
      currentWeightKg: profile.currentWeightKg,
      firstMilestoneKg: profile.firstMilestoneKg,
      secondMilestoneKg: profile.secondMilestoneKg,
      goalWeightKg: profile.goalWeightKg,
      logs: weightLogs,
    });
  }, [profile, weightLogs]);

  const topInsight = useMemo(() => {
    if (!profile) return null;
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
    })[0];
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

  if (!profile) return null;

  const waterPct = Math.min(
    100,
    Math.round((todayWaterMl / Math.max(1, profile.hydrationTargetMl)) * 100)
  );
  const pendingMeds = medicinesToday.filter((m) => m.effectiveStatus === 'pending');
  const takenMeds = medicinesToday.filter((m) => m.effectiveStatus === 'taken');
  const pendingTasks = tasks.filter(
    (tk) => !tk.isCompleted && (!tk.dueDate || tk.dueDate <= todayKey)
  );
  const habitsDoneCount = habitsToday.filter((h) => h.completedToday).length;
  const movementDoneCount = todayMovement.filter((m) => m.status === 'done').length;

  const orderedSections = [...profile.dashboardSections].sort((a, b) => a.order - b.order);

  const toggleSectionVisibility = async (id: DashboardSectionId) => {
    const next: DashboardSectionConfig[] = profile.dashboardSections.map((sec) =>
      sec.id === id ? { ...sec, visible: !sec.visible } : sec
    );
    await updateProfile({ dashboardSections: next });
  };

  const renderSection = (sec: DashboardSectionConfig) => {
    if (!sec.visible) return null;

    switch (sec.id) {
      case 'progress':
        return (
          <Card key={sec.id} elevated>
            <View style={styles.progressRow}>
              <ProgressRing
                progressPct={dailyRhythmScore}
                size={94}
                label={`${dailyRhythmScore}%`}
                sublabel="Rhythm"
              />
              <View style={styles.progressTextCol}>
                <Text style={[styles.cardTitle, { color: c.text }]}>{t.prompts.goodProgress}</Text>
                <Text style={[styles.cardSub, { color: c.textSecondary }]}>
                  {t.prompts.oneStep}
                </Text>
                <View style={styles.pillRow}>
                  <View style={[styles.statPill, { backgroundColor: c.waterSoft }]}>
                    <Text style={[styles.statPillText, { color: c.water }]}>
                      {todayWaterMl} ml
                    </Text>
                  </View>
                  <View style={[styles.statPill, { backgroundColor: c.foodSoft }]}>
                    <Text style={[styles.statPillText, { color: c.food }]}>
                      {todayMeals.length} meals
                    </Text>
                  </View>
                  <View style={[styles.statPill, { backgroundColor: c.sleepSoft }]}>
                    <Text style={[styles.statPillText, { color: c.sleep }]}>
                      {todaySleep && todaySleep.durationMinutes > 0
                        ? `${(todaySleep.durationMinutes / 60).toFixed(1)}h sleep`
                        : 'Sleep —'}
                    </Text>
                  </View>
                </View>
              </View>
              {profile.gamificationEnabled && (
                <Pressable onPress={() => router.push('/(tabs)/insights')}>
                  <ButterflyCompanion stage={butterflyStage} size={62} compact />
                </Pressable>
              )}
            </View>
          </Card>
        );

      case 'quick_actions':
        return (
          <View key={sec.id} style={styles.sectionBlock}>
            <SectionTitle title="Quick Access" subtitle="One-tap everyday essentials" />
            <View style={styles.quickGrid}>
              <Pressable
                onPress={() => router.push('/modules/water')}
                style={[styles.quickCard, { backgroundColor: c.waterSoft, borderColor: c.borderSubtle }]}
              >
                <View style={styles.quickTopRow}>
                  <Ionicons name="water" size={20} color={c.water} />
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      logWater(250);
                    }}
                    style={[styles.quickMiniBtn, { backgroundColor: c.surface }]}
                  >
                    <Text style={[styles.quickMiniText, { color: c.water }]}>+250 ml</Text>
                  </Pressable>
                </View>
                <Text style={[styles.quickTitle, { color: c.text }]}>{t.quickActions.water}</Text>
                <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                  {todayWaterMl} / {profile.hydrationTargetMl} ml ({waterPct}%)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modules/medicine')}
                style={[
                  styles.quickCard,
                  { backgroundColor: c.medicineSoft, borderColor: c.borderSubtle },
                ]}
              >
                <View style={styles.quickTopRow}>
                  <Ionicons name="medkit" size={20} color={c.medicine} />
                  <Text style={[styles.quickBadge, { color: c.medicine }]}>
                    {takenMeds.length}/{medicinesToday.length}
                  </Text>
                </View>
                <Text style={[styles.quickTitle, { color: c.text }]}>
                  {t.quickActions.medicine}
                </Text>
                <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                  {pendingMeds.length > 0
                    ? `${pendingMeds.length} pending today`
                    : medicinesToday.length > 0
                      ? 'All checked!'
                      : 'Configure slots'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modules/food')}
                style={[styles.quickCard, { backgroundColor: c.foodSoft, borderColor: c.borderSubtle }]}
              >
                <View style={styles.quickTopRow}>
                  <Ionicons name="restaurant" size={20} color={c.food} />
                  <Text style={[styles.quickBadge, { color: c.food }]}>
                    ~{macros.caloriesEst}
                  </Text>
                </View>
                <Text style={[styles.quickTitle, { color: c.text }]}>{t.quickActions.food}</Text>
                <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                  {todayMeals.length > 0 ? `${todayMeals.length} items logged` : 'Log a meal'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modules/tasks')}
                style={[
                  styles.quickCard,
                  { backgroundColor: c.primarySoft, borderColor: c.borderSubtle },
                ]}
              >
                <View style={styles.quickTopRow}>
                  <Ionicons name="checkbox" size={20} color={c.primary} />
                  <Text style={[styles.quickBadge, { color: c.primary }]}>
                    {pendingTasks.length}
                  </Text>
                </View>
                <Text style={[styles.quickTitle, { color: c.text }]}>{t.quickActions.tasks}</Text>
                <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                  {pendingTasks.length > 0 ? `${pendingTasks.length} due today` : 'All clear'}
                </Text>
              </Pressable>
            </View>
          </View>
        );

      case 'schedule':
        return (
          <Card key={sec.id}>
            <SectionTitle
              title="Today's Schedule"
              subtitle="Tasks & upcoming medicine reminders"
              rightAction={
                <Pressable onPress={() => router.push('/modules/tasks')}>
                  <Text style={[styles.linkText, { color: c.primary }]}>View all</Text>
                </Pressable>
              }
            />
            <View style={styles.listGap}>
              {pendingMeds.slice(0, 2).map((med) => (
                <Pressable
                  key={`med-${med.id}`}
                  onPress={() => router.push('/modules/medicine')}
                  style={[styles.scheduleRow, { backgroundColor: c.backgroundSecondary }]}
                >
                  <Ionicons name="time-outline" size={18} color={c.medicine} />
                  <Text style={[styles.scheduleTitle, { color: c.text }]} numberOfLines={1}>
                    {profile.lockScreenPrivacy ? 'Scheduled medicine' : med.name}
                  </Text>
                  <Text style={[styles.scheduleTime, { color: c.textSecondary }]}>
                    {formatDisplayTime(med.scheduleTime)}
                  </Text>
                </Pressable>
              ))}
              {pendingTasks.slice(0, 3).map((task) => (
                <Pressable
                  key={`task-${task.id}`}
                  onPress={() => toggleTaskItem(task.id)}
                  style={[styles.scheduleRow, { backgroundColor: c.backgroundSecondary }]}
                >
                  <Ionicons
                    name={task.isCompleted ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={c.primary}
                  />
                  <Text style={[styles.scheduleTitle, { color: c.text }]} numberOfLines={1}>
                    {task.title}
                  </Text>
                  {task.dueTime ? (
                    <Text style={[styles.scheduleTime, { color: c.textSecondary }]}>
                      {formatDisplayTime(task.dueTime)}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
              {pendingMeds.length === 0 && pendingTasks.length === 0 && (
                <Text style={[styles.emptyHint, { color: c.textSecondary }]}>
                  {t.prompts.takeItEasy}
                </Text>
              )}
            </View>
          </Card>
        );

      case 'food_hydration':
        return (
          <Card key={sec.id}>
            <SectionTitle
              title="Food & Hydration Summary"
              subtitle="Household nutrition estimates & water flow"
              rightAction={
                <Pressable onPress={() => router.push('/modules/food')}>
                  <Text style={[styles.linkText, { color: c.primary }]}>Open</Text>
                </Pressable>
              }
            />
            <View style={styles.summarySplit}>
              <View style={[styles.summaryBox, { backgroundColor: c.foodSoft }]}>
                <Text style={[styles.summaryNum, { color: c.text }]}>
                  ~{macros.caloriesEst} kcal
                </Text>
                <Text style={[styles.summaryCaption, { color: c.textSecondary }]}>
                  C {macros.carbsGEst}g • P {macros.proteinGEst}g • F {macros.fatGEst}g
                </Text>
              </View>
              <View style={[styles.summaryBox, { backgroundColor: c.waterSoft }]}>
                <Text style={[styles.summaryNum, { color: c.text }]}>{todayWaterMl} ml</Text>
                <Text style={[styles.summaryCaption, { color: c.textSecondary }]}>
                  Target {profile.hydrationTargetMl} ml ({waterPct}%)
                </Text>
              </View>
            </View>
          </Card>
        );

      case 'weight_journey':
        return weightSummary ? (
          <Card key={sec.id}>
            <SectionTitle
              title="Weight Journey"
              subtitle={
                weightSummary.inMaintenanceRange
                  ? 'Maintenance mode — steady balance'
                  : `Next gentle milestone: ${weightSummary.activeTargetKg} kg`
              }
              rightAction={
                <Pressable onPress={() => router.push('/modules/weight')}>
                  <Text style={[styles.linkText, { color: c.primary }]}>Log / View</Text>
                </Pressable>
              }
            />
            <View style={styles.weightPathRow}>
              <Text style={[styles.weightVal, { color: c.text }]}>
                {weightSummary.currentWeightKg} kg
              </Text>
              <Text style={[styles.weightMeta, { color: c.textSecondary }]}>
                Started {weightSummary.startingWeightKg} kg → {weightSummary.firstMilestoneKg} kg →{' '}
                {weightSummary.goalWeightKg} kg
              </Text>
            </View>
            <View style={[styles.progressBarTrack, { backgroundColor: c.chartGrid }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: c.primary,
                    width: `${Math.max(4, weightSummary.overallProgressPct)}%`,
                  },
                ]}
              />
            </View>
          </Card>
        ) : null;

      case 'habits_movement':
        return (
          <Card key={sec.id}>
            <SectionTitle
              title="Habits & Movement"
              subtitle={`${habitsDoneCount}/${habitsToday.length} habits • ${movementDoneCount} movement breaks`}
              rightAction={
                <Pressable onPress={() => router.push('/modules/habits')}>
                  <Text style={[styles.linkText, { color: c.primary }]}>Habits</Text>
                </Pressable>
              }
            />
            <View style={styles.habitChipWrap}>
              {habitsToday.slice(0, 4).map((h) => (
                <Pressable
                  key={h.id}
                  onPress={() => toggleHabit(h.id)}
                  style={[
                    styles.habitQuickPill,
                    {
                      backgroundColor: h.completedToday ? c.primarySoft : c.backgroundSecondary,
                      borderColor: h.completedToday ? c.primary : c.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={h.completedToday ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={h.completedToday ? c.primary : c.textMuted}
                  />
                  <Text style={[styles.habitPillText, { color: c.text }]} numberOfLines={1}>
                    {profile.language === 'tanglish' && h.titleTanglish ? h.titleTanglish : h.title}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => router.push('/modules/movement')}
              style={[styles.moveBanner, { backgroundColor: c.movementSoft }]}
            >
              <Ionicons name="walk-outline" size={18} color={c.movement} />
              <Text style={[styles.moveText, { color: c.text }]}>{t.prompts.movementBreak}</Text>
            </Pressable>
          </Card>
        );

      case 'insight':
        return topInsight ? (
          <Card key={sec.id}>
            <SectionTitle
              title="Personal Insight"
              subtitle="100% offline from your logs"
              rightAction={
                <Pressable onPress={() => router.push('/(tabs)/insights')}>
                  <Text style={[styles.linkText, { color: c.primary }]}>Ask MyAI</Text>
                </Pressable>
              }
            />
            <Text style={[styles.insightText, { color: c.text }]}>{topInsight.message}</Text>
          </Card>
        ) : null;
    }
  };

  return (
    <ScreenContainer>
      {/* Top Greeting Header */}
      <View style={styles.topHeader}>
        <View style={styles.greetingLeft}>
          <MyAILogo variant="icon" size={38} />
          <View>
            <Text style={[styles.greetingTitle, { color: c.text }]}>
              {greetingWord}, {profile.displayName}
            </Text>
            <Text style={[styles.dateText, { color: c.textSecondary }]}>
              {formatDisplayDate(todayKey)}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => setCustomizeOpen(true)}
          style={[styles.iconBtn, { backgroundColor: c.surface, borderColor: c.border }]}
        >
          <Ionicons name="options-outline" size={20} color={c.text} />
        </Pressable>
      </View>

      {orderedSections.map(renderSection)}

      {/* Customize Dashboard Modal */}
      <Modal
        visible={customizeOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCustomizeOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Customize Dashboard</Text>
            <Text style={[styles.modalSub, { color: c.textSecondary }]}>
              Show only the summaries that feel helpful to you.
            </Text>
            <View style={styles.modalList}>
              {orderedSections.map((sec) => (
                <View key={sec.id} style={styles.modalRow}>
                  <Text style={[styles.modalRowLabel, { color: c.text }]}>
                    {SECTION_LABELS[sec.id]}
                  </Text>
                  <Switch
                    value={sec.visible}
                    onValueChange={() => toggleSectionVisibility(sec.id)}
                  />
                </View>
              ))}
            </View>
            <PrimaryButton label="Done" onPress={() => setCustomizeOpen(false)} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  greetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 13,
    marginTop: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressTextCol: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 13,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  statPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 10,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickCard: {
    width: '48.3%',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  quickTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickMiniBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  quickMiniText: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickBadge: {
    fontSize: 13,
    fontWeight: '800',
  },
  quickTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  quickMeta: {
    fontSize: 12,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listGap: {
    gap: 8,
    marginTop: 10,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  scheduleTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  scheduleTime: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyHint: {
    fontSize: 13,
    marginTop: 4,
  },
  summarySplit: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  summaryBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  summaryNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  summaryCaption: {
    fontSize: 11,
    lineHeight: 16,
  },
  weightPathRow: {
    marginTop: 10,
    marginBottom: 8,
    gap: 2,
  },
  weightVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  weightMeta: {
    fontSize: 12,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 8,
    borderRadius: 999,
  },
  habitChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  habitQuickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: '48%',
  },
  habitPillText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  moveBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
  },
  moveText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  insightText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 13,
  },
  modalList: {
    gap: 6,
    marginVertical: 8,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  modalRowLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
