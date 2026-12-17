import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AnimatedEntrance,
  BouncyPressable,
  GradientSurface,
} from '@/components/ui/AnimatedPrimitives';
import { ScreenContainer, SectionTitle } from '@/components/ui/Primitives';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { sumMealMacros } from '@/utils/calculations';

export default function TrackHubScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const todaySleep = useMyAIStore((s) => s.todaySleep);
  const menstrualCycles = useMyAIStore((s) => s.menstrualCycles);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const tasks = useMyAIStore((s) => s.tasks);

  const macros = sumMealMacros(todayMeals);
  const takenMeds = medicinesToday.filter((m) => m.effectiveStatus === 'taken').length;
  const doneHabits = habitsToday.filter((h) => h.completedToday).length;
  const pendingTasks = tasks.filter((t) => !t.isCompleted).length;
  const doneMove = todayMovement.filter((m) => m.status === 'done').length;

  const modules: {
    route: string;
    title: string;
    subtitle: string;
    badge: string;
    icon: keyof typeof Ionicons.glyphMap;
    accent: string;
    softBg: string;
    visible?: boolean;
  }[] = [
    {
      route: '/modules/food',
      title: 'Food & Calories',
      subtitle: 'Indian meals, favorites & estimates',
      badge: `${todayMeals.length} items • ~${macros.caloriesEst} kcal`,
      icon: 'restaurant-outline',
      accent: c.food,
      softBg: c.foodSoft,
    },
    {
      route: '/modules/water',
      title: 'Hydration',
      subtitle: 'One-tap water & calm reminders',
      badge: `${todayWaterMl} / ${profile?.hydrationTargetMl ?? 2500} ml`,
      icon: 'water-outline',
      accent: c.water,
      softBg: c.waterSoft,
    },
    {
      route: '/modules/weight',
      title: 'Weight Journey',
      subtitle: 'Gentle trends & milestone path',
      badge: `${profile?.currentWeightKg ?? 106} kg`,
      icon: 'trending-down-outline',
      accent: c.primary,
      softBg: c.primarySoft,
    },
    {
      route: '/modules/medicine',
      title: 'Medicines',
      subtitle: 'Taken / Snooze / Skip & history',
      badge: `${takenMeds}/${medicinesToday.length} taken`,
      icon: 'medkit-outline',
      accent: c.medicine,
      softBg: c.medicineSoft,
    },
    {
      route: '/modules/sleep',
      title: 'Wake-up & Sleep',
      subtitle: 'Alarm check-in & rest rating',
      badge:
        todaySleep && todaySleep.durationMinutes > 0
          ? `${(todaySleep.durationMinutes / 60).toFixed(1)} hrs`
          : 'Log sleep',
      icon: 'moon-outline',
      accent: c.sleep,
      softBg: c.sleepSoft,
    },
    {
      route: '/modules/menstrual',
      title: 'Cycle & PCOS',
      subtitle: 'Private symptom & cycle journal',
      badge:
        menstrualCycles.length > 0
          ? `${menstrualCycles.length} cycles`
          : 'Private journal',
      icon: 'flower-outline',
      accent: c.cycle,
      softBg: c.cycleSoft,
      visible: profile?.menstrualTrackingEnabled ?? true,
    },
    {
      route: '/modules/movement',
      title: 'Movement',
      subtitle: 'Workday posture & short walks',
      badge: `${doneMove} breaks today`,
      icon: 'walk-outline',
      accent: c.movement,
      softBg: c.movementSoft,
    },
    {
      route: '/modules/habits',
      title: 'Habits',
      subtitle: 'Consistency without guilt',
      badge: `${doneHabits}/${habitsToday.length} today`,
      icon: 'sparkles-outline',
      accent: c.accent,
      softBg: c.accentSoft,
    },
    {
      route: '/modules/tasks',
      title: 'Tasks',
      subtitle: 'Personal, Work, Health & recurring',
      badge: `${pendingTasks} pending`,
      icon: 'checkbox-outline',
      accent: c.primary,
      softBg: c.secondarySoft,
    },
  ];

  return (
    <ScreenContainer>
      <GradientSurface
        startColor={c.surfaceElevated}
        endColor={c.primarySoft}
        borderColor={c.border}
      >
        <SectionTitle
          title={`Your Wellness Space, ${profile?.displayName ?? 'Friend'}`}
          subtitle="Everything stays private & offline on your phone"
        />
      </GradientSurface>

      <View style={styles.list}>
        {modules
          .filter((m) => m.visible !== false)
          .map((mod, idx) => (
            <AnimatedEntrance key={mod.route} index={idx}>
              <BouncyPressable onPress={() => router.push(mod.route as never)}>
                <GradientSurface
                  startColor={c.surface}
                  endColor={mod.softBg}
                  borderColor={c.borderSubtle}
                  borderRadius={18}
                  style={styles.moduleCard}
                >
                  <View style={styles.moduleRow}>
                    <View style={[styles.iconCircle, { backgroundColor: mod.softBg }]}>
                      <Ionicons name={mod.icon} size={22} color={mod.accent} />
                    </View>
                    <View style={styles.textCol}>
                      <Text style={[styles.modTitle, { color: c.text }]}>{mod.title}</Text>
                      <Text style={[styles.modSub, { color: c.textSecondary }]}>
                        {mod.subtitle}
                      </Text>
                      <Text style={[styles.modBadge, { color: mod.accent }]}>{mod.badge}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
                  </View>
                </GradientSurface>
              </BouncyPressable>
            </AnimatedEntrance>
          ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  moduleCard: {
    padding: 14,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  modTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modSub: {
    fontSize: 12,
  },
  modBadge: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
});
