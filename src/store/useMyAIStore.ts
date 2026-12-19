import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { initializeDatabase, resetAllUserData } from '@/database/client';
import {
  createCustomFoodItem,
  deleteMealLogEntry,
  getAllFoodItems,
  getMealLogsByDate,
  getMealLogsInRange,
  logCustomMealEntry,
  logFoodFromItem,
  repeatPreviousMeal,
  toggleFoodFavorite,
  updateMealLogEntry,
} from '@/database/repositories/foodRepository';
import {
  createHabit,
  deleteHabit,
  getAllHabits,
  getHabitsWithStatusForDate,
  toggleHabitForDate,
  updateHabit,
} from '@/database/repositories/habitRepository';
import {
  addHydrationEntry,
  deleteHydrationEntry,
  getHydrationByDate,
  getHydrationDailyTotals,
  getHydrationTotalForDate,
  undoLastHydrationEntry,
  updateHydrationEntry,
} from '@/database/repositories/hydrationRepository';
import {
  createMedicine,
  deleteMedicine,
  getAllMedicines,
  getMedicineHistory,
  getMedicinesWithStatusForDate,
  recordMedicineAction,
  updateMedicine,
} from '@/database/repositories/medicineRepository';
import {
  addOrUpdateMenstrualCycle,
  deleteMenstrualCycle,
  getAllMenstrualCycles,
  getAllMenstrualDailyLogs,
  upsertMenstrualDailyLog,
} from '@/database/repositories/menstrualRepository';
import {
  addMovementEntry,
  deleteMovementEntry,
  getMovementByDate,
  getMovementWeeklySummary,
} from '@/database/repositories/movementRepository';
import {
  getAllNotificationPreferences,
  getRecentNotificationHistory,
  updateNotificationPreference,
} from '@/database/repositories/notificationRepository';
import { getUserProfile, updateUserProfile } from '@/database/repositories/profileRepository';
import {
  deleteSleepLog,
  getAllSleepLogs,
  getSleepLogByDate,
  getWakeCheckinConfig,
  recordWakeCheckinResponse,
  updateWakeCheckinConfig,
  upsertSleepLog,
} from '@/database/repositories/sleepRepository';
import {
  createTask,
  deleteTask,
  getAllTasks,
  toggleTaskComplete,
  updateTask,
} from '@/database/repositories/taskRepository';
import {
  addWeightEntry,
  deleteWeightEntry,
  getAllWeightLogs,
  updateWeightEntry,
} from '@/database/repositories/weightRepository';
import { nativeAndroidBridge } from '@/native/widgetBridge';
import {
  NOTIFICATION_CATEGORIES,
  cancelMedicineDoseNotifications,
  rescheduleAllNotifications,
  scheduleSnoozeNotification,
} from '@/notifications/notificationEngine';
import {
  ButterflyStage,
  FlowLevel,
  FoodItem,
  Habit,
  HabitWithStatus,
  HydrationLog,
  MealLog,
  MealType,
  Medicine,
  MedicineLog,
  MedicineTimingLabel,
  MedicineWithTodayStatus,
  MenstrualCycle,
  MenstrualDailyLog,
  MenstrualMood,
  MovementLog,
  NotificationChannelKey,
  NotificationHistoryItem,
  NotificationPreference,
  SleepLog,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskRecurrence,
  UserProfile,
  WakeCheckinConfig,
  WeightLog,
} from '@/types';
import { computeButterflyStage, computeDailyRhythmScore } from '@/utils/calculations';
import { addDays, toDateKey } from '@/utils/date';

function triggerGentleHaptic(): void {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

interface MyAIState {
  isReady: boolean;
  isLoading: boolean;
  initError: string | null;
  todayKey: string;

  profile: UserProfile | null;
  todayWaterMl: number;
  yesterdayWaterMl: number;
  todayHydrationLogs: HydrationLog[];
  weeklyHydration: { dateKey: string; totalMl: number }[];

  foodItems: FoodItem[];
  todayMeals: MealLog[];
  weekMeals: MealLog[];

  weightLogs: WeightLog[];
  medicinesToday: MedicineWithTodayStatus[];
  allMedicines: Medicine[];
  medicineHistory: (MedicineLog & { medicineName: string; timingLabel: MedicineTimingLabel })[];

  wakeConfig: WakeCheckinConfig | null;
  todaySleep: SleepLog | null;
  sleepLogs: SleepLog[];

  menstrualCycles: MenstrualCycle[];
  menstrualLogs: MenstrualDailyLog[];

  todayMovement: MovementLog[];
  weeklyMovement: { dateKey: string; doneCount: number; totalMinutes: number }[];

  habitsToday: HabitWithStatus[];
  allHabits: Habit[];
  tasks: TaskItem[];

  notificationPrefs: NotificationPreference[];
  notificationHistory: NotificationHistoryItem[];

  dailyRhythmScore: number;
  butterflyPoints: number;
  butterflyStage: ButterflyStage;

  initializeApp: () => Promise<void>;
  refreshAll: () => Promise<void>;
  updateProfile: (
    patch: Partial<Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  resetAllData: () => Promise<void>;

  // Hydration
  logWater: (amountMl: number, dateKey?: string) => Promise<void>;
  editWaterLog: (id: number, amountMl: number) => Promise<void>;
  removeWaterLog: (id: number) => Promise<void>;
  undoLastWater: () => Promise<boolean>;

  // Food
  logFoodItem: (input: {
    food: FoodItem;
    mealType: MealType;
    portionLabel: string;
    quantity: number;
    isHomemade: boolean;
    notes?: string | null;
    dateKey?: string;
  }) => Promise<void>;
  logCustomFood: (input: {
    foodName: string;
    mealType: MealType;
    portionLabel: string;
    quantity: number;
    caloriesEst: number;
    carbsGEst: number;
    proteinGEst: number;
    fatGEst: number;
    fiberGEst: number;
    isHomemade: boolean;
    saveToLibrary?: boolean;
    notes?: string | null;
    dateKey?: string;
  }) => Promise<void>;
  updateMealLog: (
    id: number,
    patch: Parameters<typeof updateMealLogEntry>[1]
  ) => Promise<void>;
  deleteMealLog: (id: number) => Promise<void>;
  toggleFavoriteFood: (foodId: number) => Promise<void>;
  repeatMeal: (mealType: MealType) => Promise<number>;

  // Weight
  logWeight: (input: {
    weightKg: number;
    dateKey?: string;
    waistCm?: number | null;
    hipCm?: number | null;
    notes?: string | null;
  }) => Promise<void>;
  editWeight: (
    id: number,
    patch: Parameters<typeof updateWeightEntry>[1]
  ) => Promise<void>;
  removeWeight: (id: number) => Promise<void>;

  // Medicine
  addMedicineSchedule: (input: Parameters<typeof createMedicine>[0]) => Promise<void>;
  editMedicineSchedule: (
    id: number,
    patch: Parameters<typeof updateMedicine>[1]
  ) => Promise<void>;
  removeMedicineSchedule: (id: number) => Promise<void>;
  actOnMedicine: (
    medicineId: number,
    action: 'taken' | 'snoozed' | 'skipped' | 'pending',
    notes?: string | null
  ) => Promise<void>;

  // Sleep & Wake
  saveWakeConfig: (
    patch: Partial<Omit<WakeCheckinConfig, 'id' | 'updatedAt'>>
  ) => Promise<void>;
  respondWakeCheckin: (status: 'awake' | 'snoozed' | 'dismissed') => Promise<void>;
  saveSleepEntry: (input: Parameters<typeof upsertSleepLog>[0]) => Promise<void>;
  removeSleepEntry: (id: number) => Promise<void>;

  // Menstrual
  saveCycle: (input: Parameters<typeof addOrUpdateMenstrualCycle>[0]) => Promise<void>;
  removeCycle: (id: number) => Promise<void>;
  saveMenstrualDay: (input: {
    dateKey?: string;
    flowLevel: FlowLevel;
    painLevel: number;
    mood: MenstrualMood | null;
    symptoms: string[];
    notes?: string | null;
  }) => Promise<void>;

  // Movement
  logMovementBreak: (
    status: 'done' | 'snoozed' | 'skipped',
    durationMin?: number,
    activityLabel?: string | null
  ) => Promise<void>;
  removeMovementLog: (id: number) => Promise<void>;

  // Habits
  toggleHabit: (habitId: number, dateKey?: string) => Promise<void>;
  addHabit: (input: Parameters<typeof createHabit>[0]) => Promise<void>;
  editHabit: (id: number, patch: Parameters<typeof updateHabit>[1]) => Promise<void>;
  removeHabit: (id: number) => Promise<void>;

  // Tasks
  addTaskItem: (input: {
    title: string;
    category: TaskCategory;
    dueDate?: string | null;
    dueTime?: string | null;
    priority?: TaskPriority;
    notes?: string | null;
    recurrence?: TaskRecurrence;
  }) => Promise<void>;
  editTaskItem: (
    id: number,
    patch: Parameters<typeof updateTask>[1]
  ) => Promise<void>;
  toggleTaskItem: (id: number) => Promise<void>;
  removeTaskItem: (id: number) => Promise<void>;

  // Notifications
  updateNotifPref: (
    channelKey: NotificationChannelKey,
    patch: Parameters<typeof updateNotificationPreference>[1]
  ) => Promise<void>;
  syncSchedules: () => Promise<{ scheduledCount: number; skippedReason?: string }>;
}

async function computeButterflyTotals(
  habitsToday: HabitWithStatus[],
  weeklyHydration: { dateKey: string; totalMl: number }[],
  todayMealsCount: number,
  weeklyMovement: { dateKey: string; doneCount: number }[],
  tasks: TaskItem[],
  profile: UserProfile
): Promise<{ points: number; stage: ButterflyStage }> {
  const habitPts = habitsToday.reduce((sum, h) => sum + h.totalCompleted * 2, 0);
  const waterGoalDays = weeklyHydration.filter(
    (d) => d.totalMl >= profile.hydrationTargetMl
  ).length;
  const movePts = weeklyMovement.reduce((sum, m) => sum + m.doneCount * 3, 0);
  const tasksPts = tasks.filter((t) => t.isCompleted).length * 2;
  const points = habitPts + waterGoalDays * 5 + todayMealsCount * 2 + movePts + tasksPts;
  return {
    points,
    stage: computeButterflyStage(points),
  };
}

export const useMyAIStore = create<MyAIState>((set, get) => ({
  isReady: false,
  isLoading: false,
  initError: null,
  todayKey: toDateKey(),

  profile: null,
  todayWaterMl: 0,
  yesterdayWaterMl: 0,
  todayHydrationLogs: [],
  weeklyHydration: [],

  foodItems: [],
  todayMeals: [],
  weekMeals: [],

  weightLogs: [],
  medicinesToday: [],
  allMedicines: [],
  medicineHistory: [],

  wakeConfig: null,
  todaySleep: null,
  sleepLogs: [],

  menstrualCycles: [],
  menstrualLogs: [],

  todayMovement: [],
  weeklyMovement: [],

  habitsToday: [],
  allHabits: [],
  tasks: [],

  notificationPrefs: [],
  notificationHistory: [],

  dailyRhythmScore: 0,
  butterflyPoints: 0,
  butterflyStage: 'initial',

  initializeApp: async () => {
    try {
      set({ isLoading: true, initError: null });
      await initializeDatabase();
      await get().refreshAll();
      set({ isReady: true, isLoading: false });
      await nativeAndroidBridge.syncQuickShortcuts();
      await nativeAndroidBridge.refreshWidgets();
    } catch (err) {
      set({
        isLoading: false,
        initError: err instanceof Error ? err.message : 'Failed to initialize MyAI database',
      });
    }
  },

  refreshAll: async () => {
    const todayKey = toDateKey();
    const yesterdayKey = addDays(todayKey, -1);
    const weekStartKey = addDays(todayKey, -6);

    const [
      profile,
      todayWaterMl,
      yesterdayWaterMl,
      todayHydrationLogs,
      weeklyHydration,
      foodItems,
      todayMeals,
      weekMeals,
      weightLogs,
      medicinesToday,
      allMedicines,
      medicineHistory,
      wakeConfig,
      todaySleep,
      sleepLogs,
      menstrualCycles,
      menstrualLogs,
      todayMovement,
      weeklyMovement,
      habitsToday,
      allHabits,
      tasks,
      notificationPrefs,
      notificationHistory,
    ] = await Promise.all([
      getUserProfile(),
      getHydrationTotalForDate(todayKey),
      getHydrationTotalForDate(yesterdayKey),
      getHydrationByDate(todayKey),
      getHydrationDailyTotals(7, todayKey),
      getAllFoodItems(),
      getMealLogsByDate(todayKey),
      getMealLogsInRange(weekStartKey, todayKey),
      getAllWeightLogs(),
      getMedicinesWithStatusForDate(todayKey),
      getAllMedicines(),
      getMedicineHistory(50),
      getWakeCheckinConfig(),
      getSleepLogByDate(todayKey),
      getAllSleepLogs(60),
      getAllMenstrualCycles(),
      getAllMenstrualDailyLogs(90),
      getMovementByDate(todayKey),
      getMovementWeeklySummary(7, todayKey),
      getHabitsWithStatusForDate(todayKey),
      getAllHabits(),
      getAllTasks(),
      getAllNotificationPreferences(),
      getRecentNotificationHistory(40),
    ]);

    const medsTaken = medicinesToday.filter((m) => m.effectiveStatus === 'taken').length;
    const habitsDone = habitsToday.filter((h) => h.completedToday).length;
    const moveDone = todayMovement.filter((m) => m.status === 'done').length;
    const tasksDoneToday = tasks.filter(
      (t) => t.isCompleted && t.completedAt?.startsWith(todayKey)
    ).length;

    const dailyRhythmScore = computeDailyRhythmScore({
      waterMl: todayWaterMl,
      waterTargetMl: profile.hydrationTargetMl,
      mealsLoggedCount: todayMeals.length,
      medicinesTaken: medsTaken,
      medicinesTotal: medicinesToday.length,
      habitsDone,
      habitsTotal: habitsToday.length,
      movementBreaks: moveDone,
      tasksCompleted: tasksDoneToday,
    });

    const butterfly = await computeButterflyTotals(
      habitsToday,
      weeklyHydration,
      todayMeals.length,
      weeklyMovement,
      tasks,
      profile
    );

    set({
      todayKey,
      profile,
      todayWaterMl,
      yesterdayWaterMl,
      todayHydrationLogs,
      weeklyHydration,
      foodItems,
      todayMeals,
      weekMeals,
      weightLogs,
      medicinesToday,
      allMedicines,
      medicineHistory,
      wakeConfig,
      todaySleep,
      sleepLogs,
      menstrualCycles,
      menstrualLogs,
      todayMovement,
      weeklyMovement,
      habitsToday,
      allHabits,
      tasks,
      notificationPrefs,
      notificationHistory,
      dailyRhythmScore,
      butterflyPoints: butterfly.points,
      butterflyStage: butterfly.stage,
    });
  },

  updateProfile: async (patch) => {
    await updateUserProfile(patch);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    if (
      patch.hydrationTargetMl !== undefined ||
      patch.language !== undefined ||
      patch.lockScreenPrivacy !== undefined
    ) {
      await rescheduleAllNotifications().catch(() => {});
    }
  },

  resetAllData: async () => {
    await resetAllUserData();
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  logWater: async (amountMl, dateKey) => {
    triggerGentleHaptic();
    await addHydrationEntry(amountMl, dateKey ?? toDateKey());
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    // Stop unnecessary reminders if daily target is now reached
    const st = get();
    if (st.profile && st.todayWaterMl >= st.profile.hydrationTargetMl) {
      await rescheduleAllNotifications().catch(() => {});
    }
  },

  editWaterLog: async (id, amountMl) => {
    await updateHydrationEntry(id, amountMl);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  removeWaterLog: async (id) => {
    await deleteHydrationEntry(id);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  undoLastWater: async () => {
    const undone = await undoLastHydrationEntry(toDateKey());
    if (undone) {
      await get().refreshAll();
      await nativeAndroidBridge.refreshWidgets();
    }
    return undone;
  },

  logFoodItem: async (input) => {
    triggerGentleHaptic();
    await logFoodFromItem(input);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  logCustomFood: async (input) => {
    triggerGentleHaptic();
    if (input.saveToLibrary) {
      const created = await createCustomFoodItem({
        name: input.foodName,
        category: input.mealType,
        defaultPortionLabel: input.portionLabel,
        caloriesEst: input.caloriesEst,
        carbsGEst: input.carbsGEst,
        proteinGEst: input.proteinGEst,
        fatGEst: input.fatGEst,
        fiberGEst: input.fiberGEst,
        isHomemade: input.isHomemade,
      });
      await logFoodFromItem({
        food: created,
        mealType: input.mealType,
        portionLabel: input.portionLabel,
        quantity: input.quantity,
        isHomemade: input.isHomemade,
        notes: input.notes,
        dateKey: input.dateKey,
      });
    } else {
      await logCustomMealEntry(input);
    }
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  updateMealLog: async (id, patch) => {
    await updateMealLogEntry(id, patch);
    await get().refreshAll();
  },

  deleteMealLog: async (id) => {
    await deleteMealLogEntry(id);
    await get().refreshAll();
  },

  toggleFavoriteFood: async (foodId) => {
    await toggleFoodFavorite(foodId);
    await get().refreshAll();
  },

  repeatMeal: async (mealType) => {
    const added = await repeatPreviousMeal(mealType, toDateKey());
    if (added.length > 0) {
      triggerGentleHaptic();
      await get().refreshAll();
      await nativeAndroidBridge.refreshWidgets();
    }
    return added.length;
  },

  logWeight: async (input) => {
    triggerGentleHaptic();
    await addWeightEntry(input);
    await get().refreshAll();
  },

  editWeight: async (id, patch) => {
    await updateWeightEntry(id, patch);
    await get().refreshAll();
  },

  removeWeight: async (id) => {
    await deleteWeightEntry(id);
    await get().refreshAll();
  },

  addMedicineSchedule: async (input) => {
    await createMedicine(input);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  editMedicineSchedule: async (id, patch) => {
    await updateMedicine(id, patch);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  removeMedicineSchedule: async (id) => {
    await deleteMedicine(id);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  actOnMedicine: async (medicineId, action, notes) => {
    triggerGentleHaptic();
    const todayKey = toDateKey();
    await recordMedicineAction({
      medicineId,
      dateKey: todayKey,
      action,
      snoozeMinutes: 15,
      notes,
    });
    if (action === 'taken' || action === 'skipped') {
      await cancelMedicineDoseNotifications(medicineId, todayKey).catch(() => {});
    } else if (action === 'snoozed') {
      const med = get().allMedicines.find((m) => m.id === medicineId);
      await scheduleSnoozeNotification({
        channelKey: 'medicine',
        title: '💊 MyAI • Medicine Follow-up',
        body: get().profile?.lockScreenPrivacy
          ? 'Gentle medicine reminder (snoozed)'
          : `Time for ${med?.name ?? 'your scheduled medicine'}. Have you taken it?`,
        delayMinutes: 15,
        categoryIdentifier: NOTIFICATION_CATEGORIES.MEDICINE,
        data: { medicineId, dateKey: todayKey },
      }).catch(() => {});
    }
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  saveWakeConfig: async (patch) => {
    await updateWakeCheckinConfig(patch);
    if (patch.alarmTime) {
      await updateUserProfile({ wakeReferenceTime: patch.alarmTime });
    }
    await get().refreshAll();
    await rescheduleAllNotifications().catch(() => {});
  },

  respondWakeCheckin: async (status) => {
    triggerGentleHaptic();
    await recordWakeCheckinResponse(status, toDateKey());
    if (status === 'snoozed') {
      const delay = get().wakeConfig?.followupDelayMin ?? 5;
      await scheduleSnoozeNotification({
        channelKey: 'wakeup',
        title: 'MyAI • Morning Check-in',
        body: 'Good morning! Ezhundhutiya?',
        delayMinutes: delay,
      }).catch(() => {});
    }
    await get().refreshAll();
  },

  saveSleepEntry: async (input) => {
    triggerGentleHaptic();
    await upsertSleepLog(input);
    await get().refreshAll();
  },

  removeSleepEntry: async (id) => {
    await deleteSleepLog(id);
    await get().refreshAll();
  },

  saveCycle: async (input) => {
    await addOrUpdateMenstrualCycle(input);
    await get().refreshAll();
  },

  removeCycle: async (id) => {
    await deleteMenstrualCycle(id);
    await get().refreshAll();
  },

  saveMenstrualDay: async (input) => {
    triggerGentleHaptic();
    await upsertMenstrualDailyLog(input);
    await get().refreshAll();
  },

  logMovementBreak: async (status, durationMin, activityLabel) => {
    triggerGentleHaptic();
    await addMovementEntry({ status, durationMin, activityLabel });
    if (status === 'snoozed') {
      await scheduleSnoozeNotification({
        channelKey: 'movement',
        title: 'MyAI • Movement Break',
        body: 'Time for a small break! Konjam nadandhutu varalama?',
        delayMinutes: 15,
      }).catch(() => {});
    }
    await get().refreshAll();
  },

  removeMovementLog: async (id) => {
    await deleteMovementEntry(id);
    await get().refreshAll();
  },

  toggleHabit: async (habitId, dateKey) => {
    triggerGentleHaptic();
    await toggleHabitForDate(habitId, dateKey ?? toDateKey());
    await get().refreshAll();
  },

  addHabit: async (input) => {
    await createHabit(input);
    await get().refreshAll();
    await rescheduleAllNotifications().catch(() => {});
  },

  editHabit: async (id, patch) => {
    await updateHabit(id, patch);
    await get().refreshAll();
    await rescheduleAllNotifications().catch(() => {});
  },

  removeHabit: async (id) => {
    await deleteHabit(id);
    await get().refreshAll();
    await rescheduleAllNotifications().catch(() => {});
  },

  addTaskItem: async (input) => {
    triggerGentleHaptic();
    await createTask(input);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  editTaskItem: async (id, patch) => {
    await updateTask(id, patch);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
    await rescheduleAllNotifications().catch(() => {});
  },

  toggleTaskItem: async (id) => {
    triggerGentleHaptic();
    await toggleTaskComplete(id);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  removeTaskItem: async (id) => {
    await deleteTask(id);
    await get().refreshAll();
    await nativeAndroidBridge.refreshWidgets();
  },

  updateNotifPref: async (channelKey, patch) => {
    await updateNotificationPreference(channelKey, patch);
    await get().refreshAll();
    await rescheduleAllNotifications().catch(() => {});
  },

  syncSchedules: async () => {
    const res = await rescheduleAllNotifications();
    await get().refreshAll();
    return res;
  },
}));
