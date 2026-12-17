import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import { MyAILogo } from '@/components/brand/MyAILogo';
import { ProgressRing } from '@/components/charts/SvgCharts';
import {
  AmbientFloatingOrbs,
  AnimatedEntrance,
  AnimatedProgressBar,
  BouncyPressable,
  GradientSurface,
} from '@/components/ui/AnimatedPrimitives';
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
  progress: 'Living Companion & Daily Quests',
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
  const butterflyPoints = useMyAIStore((s) => s.butterflyPoints);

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

  const dailyQuests = [
    {
      id: 'q-water',
      label: profile.language === 'tanglish' ? '500 ml Sip' : '500 ml Water',
      xp: '+10 XP',
      done: todayWaterMl >= 500,
      route: '/modules/water',
    },
    {
      id: 'q-meal',
      label: profile.language === 'tanglish' ? '1 Meal Log' : 'Log a Meal',
      xp: '+10 XP',
      done: todayMeals.length >= 1,
      route: '/modules/food',
    },
    {
      id: 'q-move',
      label: 'Move Break',
      xp: '+10 XP',
      done: movementDoneCount >= 1,
      route: '/modules/movement',
    },
    {
      id: 'q-habit',
      label: '1 Habit',
      xp: '+10 XP',
      done: habitsDoneCount >= 1,
      route: '/modules/habits',
    },
  ];
  const questsDone = dailyQuests.filter((q) => q.done).length;

  const personalHeroPrompt =
    todayWaterMl < 500
      ? t.prompts.waterQuestion
      : todayMeals.length === 0
        ? t.prompts.breakfastCheck
        : t.prompts.goodProgress;

  const orderedSections = [...profile.dashboardSections].sort((a, b) => a.order - b.order);

  const toggleSectionVisibility = async (id: DashboardSectionId) => {
    const next: DashboardSectionConfig[] = profile.dashboardSections.map((sec) =>
      sec.id === id ? { ...sec, visible: !sec.visible } : sec
    );
    await updateProfile({ dashboardSections: next });
  };

  const renderSection = (sec: DashboardSectionConfig, idx: number) => {
    if (!sec.visible) return null;

    switch (sec.id) {
      case 'progress':
        return (
          <AnimatedEntrance key={sec.id} index={idx}>
            <GradientSurface
              startColor={c.surfaceElevated}
              endColor={c.primarySoft}
              borderColor={c.border}
            >
              <AmbientFloatingOrbs />
              <View style={styles.heroTopRow}>
                <View style={styles.heroLeft}>
                  <Text style={[styles.heroPill, { color: c.primary, backgroundColor: c.surface }]}>
                    {questsDone}/{dailyQuests.length} Daily Quests • {butterflyPoints} XP
                  </Text>
                  <Text style={[styles.heroGreeting, { color: c.text }]}>
                    {personalHeroPrompt}
                  </Text>
                  <Text style={[styles.heroSub, { color: c.textSecondary }]}>
                    {todaySleep && todaySleep.durationMinutes > 0
                      ? `Rested ${(todaySleep.durationMinutes / 60).toFixed(1)}h • ${t.prompts.oneStep}`
                      : t.prompts.oneStep}
                  </Text>
                </View>

                <ProgressRing
                  progressPct={dailyRhythmScore}
                  size={84}
                  strokeWidth={9}
                  label={`${dailyRhythmScore}%`}
                  sublabel="Rhythm"
                />
              </View>

              {profile.gamificationEnabled && (
                <View style={styles.companionEmbedded}>
                  <ButterflyCompanion
                    stage={butterflyStage}
                    points={butterflyPoints}
                    size={76}
                  />
                </View>
              )}

              {/* Gamified Daily Harmony Quests */}
              <View style={styles.questGrid}>
                {dailyQuests.map((q) => (
                  <BouncyPressable
                    key={q.id}
                    onPress={() => router.push(q.route as never)}
                    style={styles.questItemWrap}
                  >
                    <View
                      style={[
                        styles.questChip,
                        {
                          backgroundColor: q.done ? c.primary : c.surface,
                          borderColor: q.done ? c.primary : c.borderSubtle,
                        },
                      ]}
                    >
                      <Ionicons
                        name={q.done ? 'checkmark-circle' : 'sparkles-outline'}
                        size={14}
                        color={q.done ? c.primaryText : c.primary}
                      />
                      <Text
                        style={[
                          styles.questLabel,
                          { color: q.done ? c.primaryText : c.text },
                        ]}
                        numberOfLines={1}
                      >
                        {q.label}
                      </Text>
                      <Text
                        style={[
                          styles.questXp,
                          { color: q.done ? c.primaryText : c.textMuted },
                        ]}
                      >
                        {q.done ? 'Done' : q.xp}
                      </Text>
                    </View>
                  </BouncyPressable>
                ))}
              </View>
            </GradientSurface>
          </AnimatedEntrance>
        );

      case 'quick_actions':
        return (
          <AnimatedEntrance key={sec.id} index={idx} style={styles.sectionBlock}>
            <SectionTitle title="Quick Rhythm" subtitle="Tap a card to log in seconds" />
            <View style={styles.quickGrid}>
              <BouncyPressable
                onPress={() => router.push('/modules/water')}
                style={styles.quickHalf}
              >
                <GradientSurface
                  startColor={c.surface}
                  endColor={c.waterSoft}
                  borderColor={c.borderSubtle}
                  borderRadius={20}
                  style={styles.quickCardInner}
                >
                  <View style={styles.quickTopRow}>
                    <View style={[styles.quickIconCircle, { backgroundColor: c.waterSoft }]}>
                      <Ionicons name="water" size={18} color={c.water} />
                    </View>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        logWater(250);
                      }}
                      style={[styles.quickMiniBtn, { backgroundColor: c.water }]}
                    >
                      <Text style={styles.quickMiniTextWhite}>+250 ml</Text>
                    </Pressable>
                  </View>
                  <Text style={[styles.quickTitle, { color: c.text }]}>
                    {t.quickActions.water}
                  </Text>
                  <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                    {todayWaterMl} / {profile.hydrationTargetMl} ml
                  </Text>
                  <AnimatedProgressBar progressPct={waterPct} color={c.water} height={6} />
                </GradientSurface>
              </BouncyPressable>

              <BouncyPressable
                onPress={() => router.push('/modules/medicine')}
                style={styles.quickHalf}
              >
                <GradientSurface
                  startColor={c.surface}
                  endColor={c.medicineSoft}
                  borderColor={c.borderSubtle}
                  borderRadius={20}
                  style={styles.quickCardInner}
                >
                  <View style={styles.quickTopRow}>
                    <View style={[styles.quickIconCircle, { backgroundColor: c.medicineSoft }]}>
                      <Ionicons name="medkit" size={18} color={c.medicine} />
                    </View>
                    <Text style={[styles.quickBadge, { color: c.medicine }]}>
                      {takenMeds.length}/{medicinesToday.length}
                    </Text>
                  </View>
                  <Text style={[styles.quickTitle, { color: c.text }]}>
                    {t.quickActions.medicine}
                  </Text>
                  <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                    {pendingMeds.length > 0
                      ? `${pendingMeds.length} pending now`
                      : medicinesToday.length > 0
                        ? 'All checked!'
                        : 'Set slots'}
                  </Text>
                  <AnimatedProgressBar
                    progressPct={
                      medicinesToday.length > 0
                        ? Math.round((takenMeds.length / medicinesToday.length) * 100)
                        : 0
                    }
                    color={c.medicine}
                    height={6}
                  />
                </GradientSurface>
              </BouncyPressable>

              <BouncyPressable
                onPress={() => router.push('/modules/food')}
                style={styles.quickHalf}
              >
                <GradientSurface
                  startColor={c.surface}
                  endColor={c.foodSoft}
                  borderColor={c.borderSubtle}
                  borderRadius={20}
                  style={styles.quickCardInner}
                >
                  <View style={styles.quickTopRow}>
                    <View style={[styles.quickIconCircle, { backgroundColor: c.foodSoft }]}>
                      <Ionicons name="restaurant" size={18} color={c.food} />
                    </View>
                    <Text style={[styles.quickBadge, { color: c.food }]}>
                      ~{macros.caloriesEst}
                    </Text>
                  </View>
                  <Text style={[styles.quickTitle, { color: c.text }]}>{t.quickActions.food}</Text>
                  <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                    {todayMeals.length > 0
                      ? `${todayMeals.length} items • ${macros.proteinGEst}g P`
                      : 'Quick Indian log'}
                  </Text>
                </GradientSurface>
              </BouncyPressable>

              <BouncyPressable
                onPress={() => router.push('/modules/tasks')}
                style={styles.quickHalf}
              >
                <GradientSurface
                  startColor={c.surface}
                  endColor={c.primarySoft}
                  borderColor={c.borderSubtle}
                  borderRadius={20}
                  style={styles.quickCardInner}
                >
                  <View style={styles.quickTopRow}>
                    <View style={[styles.quickIconCircle, { backgroundColor: c.primarySoft }]}>
                      <Ionicons name="checkbox" size={18} color={c.primary} />
                    </View>
                    <Text style={[styles.quickBadge, { color: c.primary }]}>
                      {pendingTasks.length}
                    </Text>
                  </View>
                  <Text style={[styles.quickTitle, { color: c.text }]}>{t.quickActions.tasks}</Text>
                  <Text style={[styles.quickMeta, { color: c.textSecondary }]}>
                    {pendingTasks.length > 0 ? `${pendingTasks.length} due today` : 'All clear!'}
                  </Text>
                </GradientSurface>
              </BouncyPressable>
            </View>
          </AnimatedEntrance>
        );

      case 'schedule':
        return (
          <AnimatedEntrance key={sec.id} index={idx}>
            <Card>
              <SectionTitle
                title="Today's Flow"
                subtitle="Upcoming medicines & tasks"
                rightAction={
                  <Pressable onPress={() => router.push('/modules/tasks')}>
                    <Text style={[styles.linkText, { color: c.primary }]}>View all</Text>
                  </Pressable>
                }
              />
              <View style={styles.listGap}>
                {pendingMeds.slice(0, 2).map((med) => (
                  <BouncyPressable
                    key={`med-${med.id}`}
                    onPress={() => router.push('/modules/medicine')}
                  >
                    <View style={[styles.scheduleRow, { backgroundColor: c.medicineSoft }]}>
                      <Ionicons name="time-outline" size={18} color={c.medicine} />
                      <Text style={[styles.scheduleTitle, { color: c.text }]} numberOfLines={1}>
                        {profile.lockScreenPrivacy ? 'Scheduled medicine' : med.name}
                      </Text>
                      <Text style={[styles.scheduleTime, { color: c.medicine }]}>
                        {formatDisplayTime(med.scheduleTime)}
                      </Text>
                    </View>
                  </BouncyPressable>
                ))}
                {pendingTasks.slice(0, 3).map((task) => (
                  <BouncyPressable
                    key={`task-${task.id}`}
                    onPress={() => toggleTaskItem(task.id)}
                  >
                    <View style={[styles.scheduleRow, { backgroundColor: c.backgroundSecondary }]}>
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
                    </View>
                  </BouncyPressable>
                ))}
                {pendingMeds.length === 0 && pendingTasks.length === 0 && (
                  <Text style={[styles.emptyHint, { color: c.textSecondary }]}>
                    {t.prompts.takeItEasy}
                  </Text>
                )}
              </View>
            </Card>
          </AnimatedEntrance>
        );

      case 'food_hydration':
        return (
          <AnimatedEntrance key={sec.id} index={idx}>
            <Card>
              <SectionTitle
                title="Nutrition & Water Balance"
                subtitle="Household estimates"
                rightAction={
                  <Pressable onPress={() => router.push('/modules/food')}>
                    <Text style={[styles.linkText, { color: c.primary }]}>Open Food</Text>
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
                    {waterPct}% of {profile.hydrationTargetMl} ml
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntrance>
        );

      case 'weight_journey':
        return weightSummary ? (
          <AnimatedEntrance key={sec.id} index={idx}>
            <BouncyPressable onPress={() => router.push('/modules/weight')}>
              <GradientSurface
                startColor={c.surface}
                endColor={c.secondarySoft}
                borderColor={c.borderSubtle}
                borderRadius={20}
              >
                <SectionTitle
                  title="Weight Journey"
                  subtitle={
                    weightSummary.inMaintenanceRange
                      ? 'Maintenance mode — calm balance'
                      : `Next milestone: ${weightSummary.activeTargetKg} kg`
                  }
                  rightAction={
                    <Text style={[styles.linkText, { color: c.primary }]}>Details →</Text>
                  }
                />
                <View style={styles.weightPathRow}>
                  <Text style={[styles.weightVal, { color: c.text }]}>
                    {weightSummary.currentWeightKg} kg
                  </Text>
                  <Text style={[styles.weightMeta, { color: c.textSecondary }]}>
                    {weightSummary.startingWeightKg} kg → {weightSummary.firstMilestoneKg} kg →{' '}
                    {weightSummary.goalWeightKg} kg
                  </Text>
                </View>
                <AnimatedProgressBar
                  progressPct={Math.max(4, weightSummary.overallProgressPct)}
                  color={c.primary}
                  height={9}
                />
              </GradientSurface>
            </BouncyPressable>
          </AnimatedEntrance>
        ) : null;

      case 'habits_movement':
        return (
          <AnimatedEntrance key={sec.id} index={idx}>
            <Card>
              <SectionTitle
                title="Habits & Movement"
                subtitle={`${habitsDoneCount}/${habitsToday.length} habits • ${movementDoneCount} breaks`}
                rightAction={
                  <Pressable onPress={() => router.push('/modules/habits')}>
                    <Text style={[styles.linkText, { color: c.primary }]}>All Habits</Text>
                  </Pressable>
                }
              />
              <View style={styles.habitChipWrap}>
                {habitsToday.slice(0, 4).map((h) => (
                  <BouncyPressable
                    key={h.id}
                    onPress={() => toggleHabit(h.id)}
                    style={styles.habitPillHalf}
                  >
                    <View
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
                        {profile.language === 'tanglish' && h.titleTanglish
                          ? h.titleTanglish
                          : h.title}
                      </Text>
                    </View>
                  </BouncyPressable>
                ))}
              </View>
              <BouncyPressable onPress={() => router.push('/modules/movement')}>
                <View style={[styles.moveBanner, { backgroundColor: c.movementSoft }]}>
                  <Ionicons name="walk-outline" size={18} color={c.movement} />
                  <Text style={[styles.moveText, { color: c.text }]}>{t.prompts.movementBreak}</Text>
                </View>
              </BouncyPressable>
            </Card>
          </AnimatedEntrance>
        );

      case 'insight':
        return topInsight ? (
          <AnimatedEntrance key={sec.id} index={idx}>
            <BouncyPressable onPress={() => router.push('/(tabs)/insights')}>
              <GradientSurface
                startColor={c.surface}
                endColor={c.accentSoft}
                borderColor={c.borderSubtle}
                borderRadius={20}
              >
                <SectionTitle
                  title="Companion Insight"
                  subtitle="100% private & offline"
                  rightAction={
                    <Text style={[styles.linkText, { color: c.primary }]}>Ask MyAI →</Text>
                  }
                />
                <Text style={[styles.insightText, { color: c.text }]}>{topInsight.message}</Text>
              </GradientSurface>
            </BouncyPressable>
          </AnimatedEntrance>
        ) : null;
    }
  };

  return (
    <ScreenContainer>
      {/* Top Personalized Header */}
      <View style={styles.topHeader}>
        <View style={styles.greetingLeft}>
          <MyAILogo variant="icon" size={44} />
          <View>
            <Text style={[styles.greetingTitle, { color: c.text }]}>
              {greetingWord}, {profile.displayName}
            </Text>
            <Text style={[styles.dateText, { color: c.textSecondary }]}>
              {formatDisplayDate(todayKey)}
            </Text>
          </View>
        </View>
        <BouncyPressable onPress={() => setCustomizeOpen(true)}>
          <View style={[styles.iconBtn, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="options-outline" size={20} color={c.text} />
          </View>
        </BouncyPressable>
      </View>

      {orderedSections.map((sec, idx) => renderSection(sec, idx))}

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
              Keep your home screen calm and focused on what matters today.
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
    marginBottom: 2,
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
    fontSize: 12,
    marginTop: 1,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroLeft: {
    flex: 1,
    gap: 6,
  },
  heroPill: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  heroGreeting: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
  },
  heroSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  companionEmbedded: {
    marginTop: 14,
  },
  questGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  questItemWrap: {
    width: '48.6%',
  },
  questChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  questLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  questXp: {
    fontSize: 10,
    fontWeight: '800',
  },
  sectionBlock: {
    gap: 10,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickHalf: {
    width: '48.4%',
  },
  quickCardInner: {
    padding: 14,
    gap: 6,
    minHeight: 116,
  },
  quickTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickMiniBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  quickMiniTextWhite: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  quickBadge: {
    fontSize: 13,
    fontWeight: '800',
  },
  quickTitle: {
    fontSize: 15,
    fontWeight: '800',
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
    paddingVertical: 11,
    borderRadius: 13,
  },
  scheduleTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  scheduleTime: {
    fontSize: 12,
    fontWeight: '700',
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
  habitChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  habitPillHalf: {
    width: '48.5%',
  },
  habitQuickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  habitPillText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  moveBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 13,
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
