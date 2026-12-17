import { desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { notificationHistory, notificationPreferences } from '@/database/schema';
import { NotificationChannelKey, NotificationHistoryItem, NotificationPreference } from '@/types';

function parseDays(raw: string): number[] {
  try {
    return JSON.parse(raw) as number[];
  } catch {
    return [0, 1, 2, 3, 4, 5, 6];
  }
}

function mapPref(row: typeof notificationPreferences.$inferSelect): NotificationPreference {
  return {
    id: row.id,
    channelKey: row.channelKey as NotificationChannelKey,
    enabled: row.enabled === 1,
    intervalMinutes: row.intervalMinutes,
    startTime: row.startTime,
    endTime: row.endTime,
    quietStart: row.quietStart,
    quietEnd: row.quietEnd,
    activeDays: parseDays(row.activeDays),
    pauseUntil: row.pauseUntil,
    customMessage: row.customMessage,
    updatedAt: row.updatedAt,
  };
}

function mapHistory(row: typeof notificationHistory.$inferSelect): NotificationHistoryItem {
  return {
    id: row.id,
    notificationId: row.notificationId,
    channelKey: row.channelKey as NotificationChannelKey,
    title: row.title,
    body: row.body,
    scheduledFor: row.scheduledFor,
    status: row.status as NotificationHistoryItem['status'],
    actionTaken: row.actionTaken,
    createdAt: row.createdAt,
  };
}

export async function getAllNotificationPreferences(): Promise<NotificationPreference[]> {
  const db = await getDb();
  const rows = await db.select().from(notificationPreferences);
  return rows.map(mapPref);
}

export async function updateNotificationPreference(
  channelKey: NotificationChannelKey,
  patch: Partial<Omit<NotificationPreference, 'id' | 'channelKey' | 'updatedAt'>>
): Promise<NotificationPreference | null> {
  const db = await getDb();
  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (patch.enabled !== undefined) updates.enabled = patch.enabled ? 1 : 0;
  if (patch.intervalMinutes !== undefined) updates.intervalMinutes = patch.intervalMinutes;
  if (patch.startTime !== undefined) updates.startTime = patch.startTime;
  if (patch.endTime !== undefined) updates.endTime = patch.endTime;
  if (patch.quietStart !== undefined) updates.quietStart = patch.quietStart;
  if (patch.quietEnd !== undefined) updates.quietEnd = patch.quietEnd;
  if (patch.activeDays !== undefined) updates.activeDays = JSON.stringify(patch.activeDays);
  if (patch.pauseUntil !== undefined) updates.pauseUntil = patch.pauseUntil;
  if (patch.customMessage !== undefined) updates.customMessage = patch.customMessage;

  await db
    .update(notificationPreferences)
    .set(updates)
    .where(eq(notificationPreferences.channelKey, channelKey));

  const rows = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.channelKey, channelKey));
  return rows[0] ? mapPref(rows[0]) : null;
}

export async function logNotificationEvent(input: {
  notificationId: string;
  channelKey: NotificationChannelKey;
  title: string;
  body: string;
  scheduledFor: string;
  status: NotificationHistoryItem['status'];
  actionTaken?: string | null;
}): Promise<void> {
  const db = await getDb();
  await db.insert(notificationHistory).values({
    notificationId: input.notificationId,
    channelKey: input.channelKey,
    title: input.title,
    body: input.body,
    scheduledFor: input.scheduledFor,
    status: input.status,
    actionTaken: input.actionTaken ?? null,
    createdAt: new Date().toISOString(),
  });
}

export async function getRecentNotificationHistory(
  limitCount: number = 50
): Promise<NotificationHistoryItem[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(notificationHistory)
    .orderBy(desc(notificationHistory.createdAt), desc(notificationHistory.id))
    .limit(limitCount);
  return rows.map(mapHistory);
}
