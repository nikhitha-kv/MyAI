import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getAllHabits } from '@/database/repositories/habitRepository';
import { getMedicinesWithStatusForDate } from '@/database/repositories/medicineRepository';
import {
  getAllNotificationPreferences,
  logNotificationEvent,
} from '@/database/repositories/notificationRepository';
import { getWakeCheckinConfig } from '@/database/repositories/sleepRepository';
import { getAllTasks } from '@/database/repositories/taskRepository';
import { getUserProfile } from '@/database/repositories/profileRepository';
import { getHydrationTotalForDate } from '@/database/repositories/hydrationRepository';
import { getTranslations } from '@/localization/translations';
import {
  LanguageCode,
  NotificationChannelKey,
  NotificationPreference,
} from '@/types';
import {
  addMinutesToHHmm,
  isTimeInRange,
  parseTimeHHmm,
  toDateKey,
} from '@/utils/date';

export const NOTIFICATION_CHANNELS: Record<
  NotificationChannelKey,
  { id: string; name: string; description: string }
> = {
  medicine: {
    id: 'myai-medicine',
    name: 'Medicine Reminders',
    description: 'Scheduled medicine check-ins and follow-up reminders',
  },
  hydration: {
    id: 'myai-hydration',
    name: 'Hydration Reminders',
    description: 'Gentle reminders to sip water during your active hours',
  },
  wakeup: {
    id: 'myai-wakeup',
    name: 'Wake-up Check-ins',
    description: 'Morning check-in after your phone alarm time',
  },
  movement: {
    id: 'myai-movement',
    name: 'Movement Breaks',
    description: 'Friendly workday stretch and short walk prompts',
  },
  tasks: {
    id: 'myai-tasks',
    name: 'Task Reminders',
    description: 'Reminders for scheduled tasks and routines',
  },
  habits: {
    id: 'myai-habits',
    name: 'Habit Reminders',
    description: 'Daily and weekly habit rhythm nudges',
  },
  evening: {
    id: 'myai-evening',
    name: 'Evening Reflection',
    description: 'Optional calm evening summary check-in',
  },
};

export const NOTIFICATION_CATEGORIES = {
  MEDICINE: 'MYAI_MEDICINE_CATEGORY',
  WAKEUP: 'MYAI_WAKEUP_CATEGORY',
  MOVEMENT: 'MYAI_MOVEMENT_CATEGORY',
  HYDRATION: 'MYAI_HYDRATION_CATEGORY',
} as const;

export function registerForegroundNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function computeIntervalSlotsForDay(params: {
  startTime: string;
  endTime: string;
  intervalMinutes: number;
  quietStart: string;
  quietEnd: string;
}): { hour: number; minute: number }[] {
  const { startTime, endTime, intervalMinutes, quietStart, quietEnd } = params;
  if (intervalMinutes < 15) return [];

  const s = parseTimeHHmm(startTime);
  const e = parseTimeHHmm(endTime);
  const startMin = s.hour * 60 + s.minute;
  const endMin = e.hour * 60 + e.minute;
  if (endMin <= startMin) return [];

  const slots: { hour: number; minute: number }[] = [];
  for (let m = startMin; m <= endMin && slots.length < 16; m += intervalMinutes) {
    if (!isTimeInRange(m, quietStart, quietEnd)) {
      slots.push({ hour: Math.floor(m / 60), minute: m % 60 });
    }
  }
  return slots;
}

export async function setupAndroidNotificationChannelsAndCategories(): Promise<void> {
  if (Platform.OS === 'android') {
    for (const ch of Object.values(NOTIFICATION_CHANNELS)) {
      await Notifications.setNotificationChannelAsync(ch.id, {
        name: ch.name,
        description: ch.description,
        importance:
          ch.id === NOTIFICATION_CHANNELS.medicine.id ||
          ch.id === NOTIFICATION_CHANNELS.wakeup.id
            ? AndroidImportance.HIGH
            : AndroidImportance.DEFAULT,
        vibrationPattern: [0, 220, 120, 220],
        enableVibrate: true,
      });
    }
  }

  await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORIES.MEDICINE, [
    { identifier: 'MED_TAKEN', buttonTitle: 'Taken', options: { opensAppToForeground: false } },
    { identifier: 'MED_SNOOZE', buttonTitle: 'Snooze 15m', options: { opensAppToForeground: false } },
    { identifier: 'MED_SKIP', buttonTitle: 'Skip', options: { opensAppToForeground: false } },
  ]);

  await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORIES.WAKEUP, [
    { identifier: 'WAKE_AWAKE', buttonTitle: "I'm awake", options: { opensAppToForeground: true } },
    { identifier: 'WAKE_SNOOZE', buttonTitle: 'Snooze', options: { opensAppToForeground: false } },
    { identifier: 'WAKE_NOT_NOW', buttonTitle: 'Not now', options: { opensAppToForeground: false } },
  ]);

  await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORIES.MOVEMENT, [
    { identifier: 'MOVE_DONE', buttonTitle: 'Done', options: { opensAppToForeground: false } },
    { identifier: 'MOVE_SNOOZE', buttonTitle: 'Snooze 15m', options: { opensAppToForeground: false } },
    { identifier: 'MOVE_SKIP', buttonTitle: 'Skip today', options: { opensAppToForeground: false } },
  ]);

  await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORIES.HYDRATION, [
    { identifier: 'WATER_250', buttonTitle: '+250 ml', options: { opensAppToForeground: false } },
    { identifier: 'WATER_SNOOZE', buttonTitle: 'Later', options: { opensAppToForeground: false } },
  ]);
}

export async function getNotificationPermissionStatus(): Promise<{
  status: Notifications.PermissionStatus;
  granted: boolean;
  canAskAgain: boolean;
}> {
  const perms = await Notifications.getPermissionsAsync();
  return {
    status: perms.status,
    granted: perms.granted,
    canAskAgain: perms.canAskAgain,
  };
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

function isChannelPaused(pref: NotificationPreference): boolean {
  if (!pref.enabled) return true;
  if (!pref.pauseUntil) return false;
  return new Date(pref.pauseUntil).getTime() > Date.now();
}

function toExpoWeekday(jsDay0to6: number): number {
  // Expo WeeklyTriggerInput expects 1 = Sunday ... 7 = Saturday
  return (jsDay0to6 % 7) + 1;
}

async function scheduleManagedNotification(params: {
  identifier: string;
  channelKey: NotificationChannelKey;
  title: string;
  body: string;
  categoryIdentifier?: string;
  data?: Record<string, unknown>;
  trigger: Notifications.NotificationTriggerInput;
}): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: params.identifier,
    content: {
      title: params.title,
      body: params.body,
      categoryIdentifier: params.categoryIdentifier,
      data: {
        channelKey: params.channelKey,
        ...(params.data ?? {}),
      },
      sound: true,
    },
    trigger: params.trigger,
  });

  await logNotificationEvent({
    notificationId: params.identifier,
    channelKey: params.channelKey,
    title: params.title,
    body: params.body,
    scheduledFor: new Date().toISOString(),
    status: 'scheduled',
  });
}

export async function rescheduleAllNotifications(): Promise<{
  scheduledCount: number;
  skippedReason?: string;
}> {
  if (Platform.OS === 'web') {
    return { scheduledCount: 0, skippedReason: 'Web platform does not schedule native Android notifications' };
  }

  const perms = await getNotificationPermissionStatus();
  if (!perms.granted) {
    return { scheduledCount: 0, skippedReason: 'Notification permission not granted' };
  }

  await setupAndroidNotificationChannelsAndCategories();

  // Cancel existing managed notifications before rescheduling cleanly to avoid duplicates
  await Notifications.cancelAllScheduledNotificationsAsync();

  const [profile, prefs, wakeConfig, todayMeds, habits, tasks, todayWaterMl] =
    await Promise.all([
      getUserProfile(),
      getAllNotificationPreferences(),
      getWakeCheckinConfig(),
      getMedicinesWithStatusForDate(toDateKey()),
      getAllHabits(),
      getAllTasks(),
      getHydrationTotalForDate(toDateKey()),
    ]);

  const lang: LanguageCode = profile.language;
  const t = getTranslations(lang);
  const prefMap = new Map<NotificationChannelKey, NotificationPreference>(
    prefs.map((p) => [p.channelKey, p])
  );

  let scheduledCount = 0;

  // 1. Medicine reminders (privacy-aware on lockscreen)
  const medPref = prefMap.get('medicine');
  if (medPref && !isChannelPaused(medPref)) {
    for (const med of todayMeds) {
      const { hour, minute } = parseTimeHHmm(med.scheduleTime);
      const body = profile.lockScreenPrivacy
        ? t.prompts.medicineCheck
        : `${t.prompts.medicineCheck} (${med.name}${med.dosageLabel ? ` • ${med.dosageLabel}` : ''})`;

      await scheduleManagedNotification({
        identifier: `myai-med-${med.id}`,
        channelKey: 'medicine',
        title: 'MyAI • Medicine Check-in',
        body,
        categoryIdentifier: NOTIFICATION_CATEGORIES.MEDICINE,
        data: { medicineId: med.id },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: NOTIFICATION_CHANNELS.medicine.id,
          hour,
          minute,
          delivery: 'alarmClock',
        },
      });
      scheduledCount += 1;
    }
  }

  // 2. Wake-up check-ins (strictly after user's manually configured reference alarm)
  const wakePref = prefMap.get('wakeup');
  if (wakeConfig.enabled && wakePref && !isChannelPaused(wakePref)) {
    const checkinTime = addMinutesToHHmm(wakeConfig.alarmTime, wakeConfig.checkinDelayMin);
    const { hour, minute } = parseTimeHHmm(checkinTime);
    for (const jsDay of wakeConfig.activeDays) {
      await scheduleManagedNotification({
        identifier: `myai-wake-${jsDay}`,
        channelKey: 'wakeup',
        title: 'MyAI • Morning Rhythm',
        body: t.prompts.morningWake,
        categoryIdentifier: NOTIFICATION_CATEGORIES.WAKEUP,
        data: { alarmTime: wakeConfig.alarmTime },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: NOTIFICATION_CHANNELS.wakeup.id,
          weekday: toExpoWeekday(jsDay),
          hour,
          minute,
          delivery: 'alarmClock',
        },
      });
      scheduledCount += 1;
    }
  }

  // 3. Hydration reminders (stop once daily target reached)
  const waterPref = prefMap.get('hydration');
  if (
    waterPref &&
    !isChannelPaused(waterPref) &&
    todayWaterMl < profile.hydrationTargetMl
  ) {
    const slots = computeIntervalSlotsForDay({
      startTime: waterPref.startTime,
      endTime: waterPref.endTime,
      intervalMinutes: waterPref.intervalMinutes ?? 90,
      quietStart: waterPref.quietStart,
      quietEnd: waterPref.quietEnd,
    });
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      await scheduleManagedNotification({
        identifier: `myai-water-${i}`,
        channelKey: 'hydration',
        title: 'MyAI • Hydration',
        body: waterPref.customMessage || t.prompts.waterQuestion,
        categoryIdentifier: NOTIFICATION_CATEGORIES.HYDRATION,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: NOTIFICATION_CHANNELS.hydration.id,
          hour: slot.hour,
          minute: slot.minute,
          delivery: 'bestEffort',
        },
      });
      scheduledCount += 1;
    }
  }

  // 4. Movement reminders (workdays + work hours)
  const movePref = prefMap.get('movement');
  if (movePref && !isChannelPaused(movePref)) {
    const slots = computeIntervalSlotsForDay({
      startTime: movePref.startTime,
      endTime: movePref.endTime,
      intervalMinutes: movePref.intervalMinutes ?? 60,
      quietStart: movePref.quietStart,
      quietEnd: movePref.quietEnd,
    });
    // Schedule up to 8 daily slots filtered to active days
    const limitedSlots = slots.slice(0, 8);
    for (const jsDay of movePref.activeDays) {
      for (let i = 0; i < limitedSlots.length; i++) {
        await scheduleManagedNotification({
          identifier: `myai-move-${jsDay}-${i}`,
          channelKey: 'movement',
          title: 'MyAI • Movement Break',
          body: movePref.customMessage || t.prompts.movementBreak,
          categoryIdentifier: NOTIFICATION_CATEGORIES.MOVEMENT,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            channelId: NOTIFICATION_CHANNELS.movement.id,
            weekday: toExpoWeekday(jsDay),
            hour: limitedSlots[i].hour,
            minute: limitedSlots[i].minute,
            delivery: 'bestEffort',
          },
        });
        scheduledCount += 1;
      }
    }
  }

  // 5. Habit reminders (habits with explicit reminder times)
  const habitPref = prefMap.get('habits');
  if (habitPref && !isChannelPaused(habitPref)) {
    for (const h of habits) {
      if (!h.isActive || !h.reminderTime) continue;
      const { hour, minute } = parseTimeHHmm(h.reminderTime);
      await scheduleManagedNotification({
        identifier: `myai-habit-${h.id}`,
        channelKey: 'habits',
        title: 'MyAI • Gentle Habit',
        body: lang === 'tanglish' && h.titleTanglish ? h.titleTanglish : h.title,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: NOTIFICATION_CHANNELS.habits.id,
          hour,
          minute,
          delivery: 'bestEffort',
        },
      });
      scheduledCount += 1;
    }
  }

  // 6. Task reminders (pending future tasks with dueDate + dueTime)
  const taskPref = prefMap.get('tasks');
  if (taskPref && !isChannelPaused(taskPref)) {
    const nowMs = Date.now();
    for (const task of tasks) {
      if (task.isCompleted || !task.dueDate || !task.dueTime) continue;
      const [yr, mo, dy] = task.dueDate.split('-').map(Number);
      const { hour, minute } = parseTimeHHmm(task.dueTime);
      const targetDate = new Date(yr, (mo ?? 1) - 1, dy ?? 1, hour, minute, 0);
      if (targetDate.getTime() > nowMs + 15_000) {
        await scheduleManagedNotification({
          identifier: `myai-task-${task.id}`,
          channelKey: 'tasks',
          title: 'MyAI • Task Reminder',
          body: task.title,
          data: { taskId: task.id },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            channelId: NOTIFICATION_CHANNELS.tasks.id,
            date: targetDate,
          },
        });
        scheduledCount += 1;
      }
    }
  }

  // 7. Optional evening check-in
  const eveningPref = prefMap.get('evening');
  if (eveningPref && !isChannelPaused(eveningPref)) {
    const { hour, minute } = parseTimeHHmm(eveningPref.startTime);
    await scheduleManagedNotification({
      identifier: 'myai-evening-checkin',
      channelKey: 'evening',
      title: 'MyAI • Evening Reflection',
      body: eveningPref.customMessage || t.prompts.goodProgress,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        channelId: NOTIFICATION_CHANNELS.evening.id,
        hour,
        minute,
        delivery: 'bestEffort',
      },
    });
    scheduledCount += 1;
  }

  return { scheduledCount };
}

export async function scheduleSnoozeNotification(params: {
  channelKey: NotificationChannelKey;
  title: string;
  body: string;
  delayMinutes: number;
  categoryIdentifier?: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  if (Platform.OS === 'web') return;
  const triggerDate = new Date(Date.now() + params.delayMinutes * 60_000);
  await scheduleManagedNotification({
    identifier: `myai-snooze-${params.channelKey}-${Date.now()}`,
    channelKey: params.channelKey,
    title: params.title,
    body: params.body,
    categoryIdentifier: params.categoryIdentifier,
    data: params.data,
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNELS[params.channelKey].id,
      date: triggerDate,
    },
  });
}

export async function sendTestNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  await setupAndroidNotificationChannelsAndCategories();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'MyAI • Hello!',
      body: 'Konjam water kudichacha? Notifications are working smoothly.',
      categoryIdentifier: NOTIFICATION_CATEGORIES.HYDRATION,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      channelId: NOTIFICATION_CHANNELS.hydration.id,
      seconds: 3,
      repeats: false,
    },
  });
}
