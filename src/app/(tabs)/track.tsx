import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
  const todayKey = useMyAIStore((s) => s.todayKey);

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
      title: 'Food & Calorie Tracker',
      subtitle: 'Indian meals, favorites, portions & estimates',
      badge: `${todayMeals.length} items • ~${macros.caloriesEst} kcal`,
      icon: 'restaurant-outline',
      accent: c.food,
      softBg: c.foodSoft,
    },
    {
      route: '/modules/water',
      title: 'Hydration Tracker',
      subtitle: 'One-tap water logging & gentle intervals',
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
      title: 'Medicine Reminders',
      subtitle: 'Schedules, Taken / Snooze / Skip & history',
      badge: `${takenMeds}/${medicinesToday.length} taken`,
      icon: 'medkit-outline',
      accent: c.medicine,
      softBg: c.medicineSoft,
    },
    {
      route: '/modules/sleep',
      title: 'Wake-up & Sleep',
      subtitle: 'Manual alarm check-in & sleep quality',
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
      title: 'Cycle & PCOS Journal',
      subtitle: 'Private symptom, mood & irregular cycle log',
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
      title: 'Movement & Breaks',
      subtitle: 'Workday posture & short walk check-ins',
      badge: `${doneMove} breaks today`,
      icon: 'walk-outline',
      accent: c.movement,
      softBg: c.movementSoft,
    },
    {
      route: '/modules/habits',
      title: 'Habits & Routines',
      subtitle: 'Flexible consistency without streak guilt',
      badge: `${doneHabits}/${habitsToday.length} today`,
      icon: 'sparkles-outline',
      accent: c.accent,
      softBg: c.accentSoft,
    },
    {
      route: '/modules/tasks',
      title: 'Task Manager',
      subtitle: 'Personal, Work, Health & recurring tasks',
      badge: `${pendingTasks} pending (${todayKey})`,
      icon: 'checkbox-outline',
      accent: c.primary,
      softBg: c.secondarySoft,
    },
  ];

  return (
    <ScreenContainer>
      <SectionTitle
        title="Track Your Rhythm"
        subtitle="Every module saves privately to local SQLite"
      />

      <View style={styles.list}>
        {modules
          .filter((m) => m.visible !== false)
          .map((mod) => (
            <Pressable
              key={mod.route}
              onPress={() => router.push(mod.route as never)}
              style={({ pressed }) => [
                styles.moduleCard,
                {
                  backgroundColor: c.surface,
                  borderColor: c.borderSubtle,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: mod.softBg }]}>
                <Ionicons name={mod.icon} size={22} color={mod.accent} />
              </View>
              <View style={styles.textCol}>
                <Text style={[styles.modTitle, { color: c.text }]}>{mod.title}</Text>
                <Text style={[styles.modSub, { color: c.textSecondary }]}>{mod.subtitle}</Text>
                <Text style={[styles.modBadge, { color: mod.accent }]}>{mod.badge}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
            </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  modTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  modSub: {
    fontSize: 12,
  },
  modBadge: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});
