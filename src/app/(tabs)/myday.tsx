import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ButterflyCompanion } from '@/components/brand/ButterflyCompanion';
import { AnimatedEntrance, BouncyPressable } from '@/components/ui/AnimatedPrimitives';
import { Card, ScreenContainer } from '@/components/ui/Primitives';
import { generateDeterministicInsights } from '@/features/insights/insightEngine';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { formatDisplayDate, toDateKey } from '@/utils/date';

export default function MyDayScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const yesterdayWaterMl = useMyAIStore((s) => s.yesterdayWaterMl);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const weekMeals = useMyAIStore((s) => s.weekMeals);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const tasks = useMyAIStore((s) => s.tasks);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const butterflyStage = useMyAIStore((s) => s.butterflyStage);
  const butterflyPoints = useMyAIStore((s) => s.butterflyPoints);
  const toggleTaskItem = useMyAIStore((s) => s.toggleTaskItem);

  const insights = useMemo(() => {
    if (!profile) return [];
    return generateDeterministicInsights({
      profile,
      todayKey: toDateKey(),
      todayWaterMl,
      yesterdayWaterMl,
      todayMeals,
      weekMeals,
      medicinesToday,
      medicineHistoryCount: medicinesToday.length,
      tasks,
      habitsToday,
      sleepLogs,
      weightLogs,
      todayMovement,
    });
  }, [
    profile,
    todayWaterMl,
    yesterdayWaterMl,
    todayMeals,
    weekMeals,
    medicinesToday,
    tasks,
    habitsToday,
    sleepLogs,
    weightLogs,
    todayMovement,
  ]);

  const moduleLinks: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    bg: string;
    route: string;
  }[] = [
    {
      title: 'Food & Meals',
      subtitle: `${todayMeals.length} logged today`,
      icon: 'restaurant',
      color: c.food,
      bg: c.foodSoft,
      route: '/modules/food',
    },
    {
      title: 'Water',
      subtitle: `${todayWaterMl} / ${profile?.hydrationTargetMl ?? 2500} ml`,
      icon: 'water',
      color: c.water,
      bg: c.waterSoft,
      route: '/modules/water',
    },
    {
      title: 'Medicine',
      subtitle: `${medicinesToday.filter((m) => m.effectiveStatus === 'taken').length}/${medicinesToday.length} taken`,
      icon: 'medkit',
      color: c.medicine,
      bg: c.medicineSoft,
      route: '/modules/medicine',
    },
    {
      title: 'Sleep & Wake',
      subtitle: sleepLogs[0]
        ? `${(sleepLogs[0].durationMinutes / 60).toFixed(1)}h last logged`
        : 'Log sleep',
      icon: 'moon',
      color: c.sleep,
      bg: c.sleepSoft,
      route: '/modules/sleep',
    },
    ...(profile?.menstrualTrackingEnabled !== false
      ? [
          {
            title: 'Cycle & PCOS',
            subtitle: 'Interactive calendar',
            icon: 'flower' as keyof typeof Ionicons.glyphMap,
            color: c.cycle,
            bg: c.cycleSoft,
            route: '/modules/menstrual',
          },
        ]
      : []),
    {
      title: 'Movement',
      subtitle: `${todayMovement.filter((m) => m.status === 'done').length} breaks today`,
      icon: 'walk',
      color: c.movement,
      bg: c.movementSoft,
      route: '/modules/movement',
    },
    {
      title: 'Weight Journey',
      subtitle: `${weightLogs[0]?.weightKg ?? profile?.currentWeightKg ?? 106} kg`,
      icon: 'trending-down',
      color: c.primary,
      bg: c.primarySoft,
      route: '/modules/weight',
    },
    {
      title: 'Habits',
      subtitle: `${habitsToday.filter((h) => h.completedToday).length}/${habitsToday.length} today`,
      icon: 'sparkles',
      color: c.secondary,
      bg: c.secondarySoft,
      route: '/modules/habits',
    },
    {
      title: 'Tasks',
      subtitle: `${tasks.filter((t) => !t.isCompleted).length} pending`,
      icon: 'checkbox',
      color: c.accent,
      bg: c.accentSoft,
      route: '/modules/tasks',
    },
    {
      title: 'Activity Calendar',
      subtitle: 'Full history',
      icon: 'calendar',
      color: c.primary,
      bg: c.primarySoft,
      route: '/(tabs)/calendar',
    },
  ];

  return (
    <ScreenContainer>
      <AnimatedEntrance index={0}>
        <View style={styles.header}>
          <Text style={[styles.date, { color: c.textMuted }]}>{formatDisplayDate(toDateKey())}</Text>
          <Text style={[styles.title, { color: c.text }]}>My Day</Text>
        </View>
      </AnimatedEntrance>

      {profile?.gamificationEnabled !== false ? (
        <AnimatedEntrance index={1}>
          <View style={styles.spacer}>
            <ButterflyCompanion
              stage={butterflyStage}
              points={butterflyPoints}
              reducedMotion={profile?.reducedMotion ?? false}
            />
          </View>
        </AnimatedEntrance>
      ) : null}

      {/* Grounded Personal Insights */}
      {insights.length > 0 ? (
        <AnimatedEntrance index={2}>
          <Card style={styles.sectionCard}>
            <View style={styles.sectionTop}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Personal Insights</Text>
              <Pressable onPress={() => router.push('/(tabs)/insights')}>
                <Text style={[styles.seeAll, { color: c.primary }]}>Ask AI →</Text>
              </Pressable>
            </View>
            <View style={styles.insightList}>
              {insights.slice(0, 3).map((ins) => (
                <View
                  key={ins.id}
                  style={[styles.insightRow, { backgroundColor: c.surfaceTint }]}
                >
                  <Text style={[styles.insightTitle, { color: c.text }]}>
                    {ins.category.toUpperCase()}
                  </Text>
                  <Text style={[styles.insightBody, { color: c.textSecondary }]}>
                    {ins.message}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        </AnimatedEntrance>
      ) : null}

      {/* Today's Tasks Preview */}
      <AnimatedEntrance index={3}>
        <Card style={styles.sectionCard}>
          <View style={styles.sectionTop}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Today&apos;s Tasks</Text>
            <Pressable onPress={() => router.push('/modules/tasks')}>
              <Text style={[styles.seeAll, { color: c.primary }]}>Manage</Text>
            </Pressable>
          </View>
          {tasks.length === 0 ? (
            <Text style={[styles.emptyText, { color: c.textMuted }]}>
              No tasks scheduled for today.
            </Text>
          ) : (
            tasks.slice(0, 4).map((task) => (
              <Pressable
                key={task.id}
                onPress={() => {
                  toggleTaskItem(task.id).catch(() => {});
                }}
                style={styles.taskRow}
              >
                <Ionicons
                  name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={task.isCompleted ? c.success : c.textMuted}
                />
                <Text
                  style={[
                    styles.taskText,
                    {
                      color: task.isCompleted ? c.textMuted : c.text,
                      textDecorationLine: task.isCompleted ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {task.title}
                </Text>
              </Pressable>
            ))
          )}
        </Card>
      </AnimatedEntrance>

      {/* Contextual Modules */}
      <AnimatedEntrance index={4}>
        <Text style={[styles.gridHeading, { color: c.textSecondary }]}>All Wellness Areas</Text>
        <View style={styles.grid}>
          {moduleLinks.map((item) => (
            <BouncyPressable
              key={item.title}
              onPress={() => router.push(item.route as never)}
              style={[styles.tile, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={[styles.tileIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={19} color={item.color} />
              </View>
              <Text style={[styles.tileTitle, { color: c.text }]}>{item.title}</Text>
              <Text style={[styles.tileSub, { color: c.textMuted }]}>{item.subtitle}</Text>
            </BouncyPressable>
          ))}
        </View>
      </AnimatedEntrance>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 12,
  },
  date: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
  },
  spacer: {
    marginBottom: 14,
  },
  sectionCard: {
    padding: 16,
    gap: 10,
    marginBottom: 14,
  },
  sectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '800',
  },
  insightList: {
    gap: 8,
  },
  insightRow: {
    borderRadius: 14,
    padding: 12,
    gap: 3,
  },
  insightTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  insightBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '600',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  taskText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  gridHeading: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48.4%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  tileSub: {
    fontSize: 12,
    fontWeight: '600',
  },
});
