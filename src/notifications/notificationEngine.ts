import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getAllHabits } from '@/database/repositories/habitRepository';
import { getHydrationTotalForDate } from '@/database/repositories/hydrationRepository';
import {
  getAllMedicines,
  getMedicinesWithStatusForDate,
  isMedicineScheduledForDate,
  markPastUnactedMedicinesMissed,
} from '@/database/repositories/medicineRepository';
import {
  getAllNotificationPreferences,
  getRecentNotificationHistory,
  logNotificationEvent,
} from '@/database/repositories/notificationRepository';
import { getUserProfile } from '@/database/repositories/profileRepository';
import { getWakeCheckinConfig } from '@/database/repositories/sleepRepository';
import { getAllTasks } from '@/database/repositories/taskRepository';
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
    description: 'Gentle, low-frequency reminders to sip water during active hours',
  },
  wakeup: {
    id: 'myai-wakeup',
    name: 'Wake-up Check-ins',
    description: 'Warm morning check-in after your phone alarm time',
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

/**
 * Computes notification slots inside active hours while excluding quiet hours.
 * Optional maxSlots caps daily notifications and spreads them evenly so the user is never spammed.
 */
export function computeIntervalSlotsForDay(params: {
  startTime: string;
  endTime: string;
  intervalMinutes: number;
  quietStart: string;
  quietEnd: string;
  maxSlots?: number;
}): { hour: number; minute: number }[] {
  const { startTime, endTime, intervalMinutes, quietStart, quietEnd, maxSlots } = params;
  if (intervalMinutes < 15) return [];

  const s = parseTimeHHmm(startTime);
  const e = parseTimeHHmm(endTime);
  const startMin = s.hour * 60 + s.minute;
  const endMin = e.hour * 60 + e.minute;
  if (endMin <= startMin) return [];

  const rawSlots: { hour: number; minute: number }[] = [];
  for (let m = startMin; m <= endMin && rawSlots.length < 16; m += intervalMinutes) {
    if (!isTimeInRange(m, quietStart, quietEnd)) {
      rawSlots.push({ hour: Math.floor(m / 60), minute: m % 60 });
    }
  }

  if (!maxSlots || rawSlots.length <= maxSlots) {
    return rawSlots;
  }

  // Spread evenly across the day instead of clustering or nagging every hour
  const picked: { hour: number; minute: number }[] = [];
  const step = (rawSlots.length - 1) / Math.max(1, maxSlots - 1);
  for (let i = 0; i < maxSlots; i++) {
    picked.push(rawSlots[Math.round(i * step)]);
  }
  return picked;
}

function buildWarmHydrationMessage(
  index: number,
  name: string,
  lang: LanguageCode,
  customMessage: string | null
): { title: string; body: string } {
  if (customMessage && customMessage !== 'Konjam water kudichacha?' && index === 0) {
    return { title: `💧 Sip Break for ${name}`, body: customMessage };
  }
  const tanglishPool = [
    {
      title: `💧 Morning Hydration, ${name}`,
      body: 'Konjam water kudichacha? Even 150 ml starts your rhythm softly.',
    },
    {
      title: '🌿 Midday Fresh Reset',
      body: 'Oru chinna water break edukkalam — your butterfly companion is cheering for you!',
    },
    {
      title: '✨ Gentle Afternoon Sip',
      body: 'Konjam thanni kudichiko — steady sips keep afternoon tiredness away.',
    },
    {
      title: '🌸 Calm Evening Top-up',
      body: `Almost done for today, ${name}! One relaxing sip before evening winds down.`,
    },
  ];
  const enPool = [
    {
      title: `💧 Morning Hydration, ${name}`,
      body: 'Had a sip of water yet? Even 150 ml sets a gentle pace for your day.',
    },
    {
      title: '🌿 Midday Fresh Reset',
      body: 'Time for a refreshing sip — your butterfly companion is growing with you!',
    },
    {
      title: '✨ Gentle Afternoon Sip',
      body: 'A quick drink of water helps keep energy calm and steady.',
    },
    {
      title: '🌸 Evening Top-up',
      body: `Winding down soon, ${name} — enjoy one more easy sip whenever ready.`,
    },
  ];
  const pool = lang === 'tanglish' ? tanglishPool : enPool;
  return pool[index % pool.length];
}

function buildWarmMovementMessage(
  index: number,
  name: string,
  lang: LanguageCode
): { title: string; body: string } {
  const tanglishPool = [
    {
      title: '🦋 Stretch & Breathe',
      body: `Konjam nadandhutu varalama, ${name}? Just 2 minutes resets your shoulders.`,
    },
    {
      title: '🌿 Desk Pause',
      body: 'Time for a small break! Stand up, relax your eyes, and take a slow breath.',
    },
    {
      title: '✨ Gentle Walk Moment',
      body: 'Oru chinna walk poitu varalama? Zero pressure — move at your own pace.',
    },
    {
      title: '🌸 Unwind Your Posture',
      body: 'Long sitting session? Roll your shoulders gently and sip some water.',
    },
  ];
  const enPool = [
    {
      title: '🦋 Stretch & Breathe',
      body: `Care for a 2-minute stretch break, ${name}? Your shoulders will thank you.`,
    },
    {
      title: '🌿 Desk Pause',
      body: 'Time for a small break! Rest your eyes and take a calm walk around.',
    },
    {
      title: '✨ Gentle Walk Moment',
      body: 'A short stroll helps reset focus — no rush, just gentle movement.',
    },
    {
      title: '🌸 Unwind Your Posture',
      body: 'Pause for a moment, roll your shoulders, and breathe easy.',
    },
  ];
  const pool = lang === 'tanglish' ? tanglishPool : enPool;
  return pool[index % pool.length];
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
        vibrationPattern: [0, 120, 80, 120],
        enableVibrate: true,
        lightColor: '#4E9A6E',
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
    { identifier: 'MOVE_DONE', buttonTitle: 'Done ✓', options: { opensAppToForeground: false } },
    { identifier: 'MOVE_SNOOZE', buttonTitle: 'Later', options: { opensAppToForeground: false } },
    { identifier: 'MOVE_SKIP', buttonTitle: 'Quiet today', options: { opensAppToForeground: false } },
  ]);

  await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORIES.HYDRATION, [
    { identifier: 'WATER_250', buttonTitle: '+250 ml 💧', options: { opensAppToForeground: false } },
    { identifier: 'WATER_QUIET_TODAY', buttonTitle: 'Quiet today', options: { opensAppToForeground: false } },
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
  return (jsDay0to6 % 7) + 1;
}

async function scheduleManagedNotification(params: {
  identifier: string;
  channelKey: NotificationChannelKey;
  title: string;
  subtitle?: string;
  body: string;
  categoryIdentifier?: string;
  data?: Record<string, unknown>;
  trigger: Notifications.NotificationTriggerInput;
}): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: params.identifier,
    content: {
      title: params.title,
      subtitle: params.subtitle ?? 'MyAI Companion',
      body: params.body,
      categoryIdentifier: params.categoryIdentifier,
      color: '#4E9A6E',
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

export async function cancelMedicineDoseNotifications(
  medicineId: number,
  dateKey: string = toDateKey()
): Promise<void> {
  if (Platform.OS === 'web') return;
  const idsToCancel = [
    `myai-med-${medicineId}-${dateKey}`,
    `myai-med-snooze-${medicineId}-${dateKey}`,
    `myai-med-${medicineId}`,
  ];
  for (const id of idsToCancel) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  }
}

export async function getNotificationDiagnosticSnapshot() {
  const [perms, history, scheduled] = await Promise.all([
    getNotificationPermissionStatus(),
    getRecentNotificationHistory(30),
    Platform.OS === 'web'
      ? Promise.resolve([])
      : Notifications.getAllScheduledNotificationsAsync().catch(() => []),
  ]);
  return {
    permissions: perms,
    scheduledCount: scheduled.length,
    scheduledItems: scheduled.map((s: Notifications.NotificationRequest) => ({
      identifier: s.identifier,
      title: s.content?.title ?? 'Notification',
      channelKey: String((s.content?.data as Record<string, unknown> | undefined)?.channelKey ?? 'unknown'),
    })),
    history,
  };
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
  await markPastUnactedMedicinesMissed().catch(() => 0);
  await Notifications.cancelAllScheduledNotificationsAsync();

  const todayKey = toDateKey();
  const [profile, prefs, wakeConfig, allMeds, todayMeds, habits, tasks, todayWaterMl] =
    await Promise.all([
      getUserProfile(),
      getAllNotificationPreferences(),
      getWakeCheckinConfig(),
      getAllMedicines(),
      getMedicinesWithStatusForDate(todayKey),
      getAllHabits(),
      getAllTasks(),
      getHydrationTotalForDate(todayKey),
    ]);

  const lang: LanguageCode = profile.language;
  const t = getTranslations(lang);
  const name = profile.displayName || 'Friend';
  const prefMap = new Map<NotificationChannelKey, NotificationPreference>(
    prefs.map((p) => [p.channelKey, p])
  );
  const todayMedStatusMap = new Map(todayMeds.map((m) => [m.id, m.effectiveStatus]));

  let scheduledCount = 0;

  // 1. Medicine reminders (7-day per-occurrence scheduling; never recreates taken/skipped doses)
  const medPref = prefMap.get('medicine');
  if (medPref && !isChannelPaused(medPref)) {
    const nowMs = Date.now();
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const targetDayDate = new Date(nowMs + dayOffset * 86_400_000);
      const dayKey = toDateKey(targetDayDate);
      const [yr, mo, dy] = dayKey.split('-').map(Number);

      for (const med of allMeds) {
        if (!isMedicineScheduledForDate(med, dayKey)) continue;
        if (dayOffset === 0) {
          const status = todayMedStatusMap.get(med.id) ?? 'pending';
          if (status === 'taken' || status === 'skipped') {
            continue;
          }
        }

        const { hour, minute } = parseTimeHHmm(med.scheduleTime);
        const fireAt = new Date(yr, (mo ?? 1) - 1, dy ?? 1, hour, minute, 0);
        if (fireAt.getTime() <= nowMs + 10_000) continue;

        const body = profile.lockScreenPrivacy
          ? 'Your medicine reminder is here. Tap Taken, Snooze, or Skip when ready.'
          : `Time for ${med.name}${med.dosageLabel ? ` (${med.dosageLabel})` : ''}. Have you taken it?`;

        await scheduleManagedNotification({
          identifier: `myai-med-${med.id}-${dayKey}`,
          channelKey: 'medicine',
          title: '💊 Gentle Medicine Check-in',
          body,
          categoryIdentifier: NOTIFICATION_CATEGORIES.MEDICINE,
          data: { medicineId: med.id, dateKey: dayKey },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            channelId: NOTIFICATION_CHANNELS.medicine.id,
            date: fireAt,
            delivery: 'alarmClock',
          },
        });
        scheduledCount += 1;
      }
    }
  }

  // 2. Wake-up check-ins (warm morning greeting after user's manually configured reference alarm)
  const wakePref = prefMap.get('wakeup');
  if (wakeConfig.enabled && wakePref && !isChannelPaused(wakePref)) {
    const checkinTime = addMinutesToHHmm(wakeConfig.alarmTime, wakeConfig.checkinDelayMin);
    const { hour, minute } = parseTimeHHmm(checkinTime);
    for (const jsDay of wakeConfig.activeDays) {
      await scheduleManagedNotification({
        identifier: `myai-wake-${jsDay}`,
        channelKey: 'wakeup',
        title: `🌅 Good morning, ${name}!`,
        body:
          lang === 'tanglish'
            ? 'Ezhundhutiya? Tap when you are up — take your morning calmly.'
            : 'Are you awake? Tap when ready — start your morning gently.',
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

  // 3. Hydration reminders (anti-nag: max 4 evenly spaced slots/day, stops once daily goal reached)
  const waterPref = prefMap.get('hydration');
  if (
    waterPref &&
    !isChannelPaused(waterPref) &&
    todayWaterMl < profile.hydrationTargetMl
  ) {
    const slots = computeIntervalSlotsForDay({
      startTime: waterPref.startTime,
      endTime: waterPref.endTime,
      intervalMinutes: Math.max(90, waterPref.intervalMinutes ?? 120),
      quietStart: waterPref.quietStart,
      quietEnd: waterPref.quietEnd,
      maxSlots: 4,
    });
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const msg = buildWarmHydrationMessage(i, name, lang, waterPref.customMessage);
      await scheduleManagedNotification({
        identifier: `myai-water-${i}`,
        channelKey: 'hydration',
        title: msg.title,
        body: msg.body,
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

  // 4. Movement reminders (strictly inside configured working hours & workdays)
  const movePref = prefMap.get('movement');
  if (movePref && !isChannelPaused(movePref)) {
    const workDays = profile.workDays.length > 0 ? profile.workDays : movePref.activeDays;
    const slots = computeIntervalSlotsForDay({
      startTime: profile.workStartTime || movePref.startTime,
      endTime: profile.workEndTime || movePref.endTime,
      intervalMinutes: Math.max(60, movePref.intervalMinutes ?? 75),
      quietStart: movePref.quietStart,
      quietEnd: movePref.quietEnd,
      maxSlots: 4,
    });
    for (const jsDay of workDays) {
      for (let i = 0; i < slots.length; i++) {
        const msg = buildWarmMovementMessage(i, name, lang);
        await scheduleManagedNotification({
          identifier: `myai-move-${jsDay}-${i}`,
          channelKey: 'movement',
          title: msg.title,
          body: msg.body,
          categoryIdentifier: NOTIFICATION_CATEGORIES.MOVEMENT,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            channelId: NOTIFICATION_CHANNELS.movement.id,
            weekday: toExpoWeekday(jsDay),
            hour: slots[i].hour,
            minute: slots[i].minute,
            delivery: 'bestEffort',
          },
        });
        scheduledCount += 1;
      }
    }
  }

  // 5. Habit reminders (only habits with explicit user reminder time)
  const habitPref = prefMap.get('habits');
  if (habitPref && !isChannelPaused(habitPref)) {
    for (const h of habits) {
      if (!h.isActive || !h.reminderTime) continue;
      const { hour, minute } = parseTimeHHmm(h.reminderTime);
      await scheduleManagedNotification({
        identifier: `myai-habit-${h.id}`,
        channelKey: 'habits',
        title: '✨ Gentle Habit Nudge',
        body: `${lang === 'tanglish' && h.titleTanglish ? h.titleTanglish : h.title} — one small step at a time.`,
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
          title: '✅ Task Check-in',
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

  // 7. Optional evening reflection
  const eveningPref = prefMap.get('evening');
  if (eveningPref && !isChannelPaused(eveningPref)) {
    const { hour, minute } = parseTimeHHmm(eveningPref.startTime);
    await scheduleManagedNotification({
      identifier: 'myai-evening-checkin',
      channelKey: 'evening',
      title: `🌙 Calm Evening Check-in, ${name}`,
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
  const medId = params.data?.medicineId;
  const dateKey = String(params.data?.dateKey ?? toDateKey());
  const identifier =
    params.channelKey === 'medicine' && typeof medId === 'number'
      ? `myai-med-snooze-${medId}-${dateKey}`
      : `myai-snooze-${params.channelKey}-${Date.now()}`;

  if (params.channelKey === 'medicine' && typeof medId === 'number') {
    await cancelMedicineDoseNotifications(medId, dateKey);
  }

  await scheduleManagedNotification({
    identifier,
    channelKey: params.channelKey,
    title: params.title,
    body: params.body,
    categoryIdentifier: params.categoryIdentifier,
    data: params.data,
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      channelId: NOTIFICATION_CHANNELS[params.channelKey].id,
      date: triggerDate,
      delivery: params.channelKey === 'medicine' ? 'alarmClock' : 'bestEffort',
    },
  });
}

export async function sendTestNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  await setupAndroidNotificationChannelsAndCategories();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🦋 MyAI • Gentle Check-in',
      subtitle: 'Your Rhythm Companion',
      body: 'Hey! 💧 Time for a little sip of water — tap +250 ml right here or "Quiet today" anytime.',
      categoryIdentifier: NOTIFICATION_CATEGORIES.HYDRATION,
      color: '#4E9E82',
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
