import { desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { sleepLogs, wakeCheckinConfig } from '@/database/schema';
import { SleepLog, WakeCheckinConfig } from '@/types';
import { toDateKey } from '@/utils/date';

function parseDays(raw: string): number[] {
  try {
    return JSON.parse(raw) as number[];
  } catch {
    return [0, 1, 2, 3, 4, 5, 6];
  }
}

function mapSleepLog(row: typeof sleepLogs.$inferSelect): SleepLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    bedtimeIso: row.bedtimeIso,
    wakeTimeIso: row.wakeTimeIso,
    durationMinutes: row.durationMinutes,
    qualityRating: row.qualityRating,
    wakeCheckinStatus: row.wakeCheckinStatus as SleepLog['wakeCheckinStatus'],
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export async function getWakeCheckinConfig(): Promise<WakeCheckinConfig> {
  const db = await getDb();
  const rows = await db.select().from(wakeCheckinConfig).where(eq(wakeCheckinConfig.id, 1));
  if (!rows[0]) {
    throw new Error('Wake check-in config missing');
  }
  const row = rows[0];
  return {
    id: row.id,
    alarmTime: row.alarmTime,
    activeDays: parseDays(row.activeDays),
    checkinDelayMin: row.checkinDelayMin,
    followupDelayMin: row.followupDelayMin,
    maxFollowups: row.maxFollowups,
    enabled: row.enabled === 1,
    updatedAt: row.updatedAt,
  };
}

export async function updateWakeCheckinConfig(
  patch: Partial<Omit<WakeCheckinConfig, 'id' | 'updatedAt'>>
): Promise<WakeCheckinConfig> {
  const db = await getDb();
  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (patch.alarmTime !== undefined) updates.alarmTime = patch.alarmTime;
  if (patch.activeDays !== undefined) updates.activeDays = JSON.stringify(patch.activeDays);
  if (patch.checkinDelayMin !== undefined) updates.checkinDelayMin = patch.checkinDelayMin;
  if (patch.followupDelayMin !== undefined) updates.followupDelayMin = patch.followupDelayMin;
  if (patch.maxFollowups !== undefined) updates.maxFollowups = patch.maxFollowups;
  if (patch.enabled !== undefined) updates.enabled = patch.enabled ? 1 : 0;

  await db.update(wakeCheckinConfig).set(updates).where(eq(wakeCheckinConfig.id, 1));
  return getWakeCheckinConfig();
}

export async function getAllSleepLogs(limitCount: number = 60): Promise<SleepLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(sleepLogs)
    .orderBy(desc(sleepLogs.dateKey), desc(sleepLogs.id))
    .limit(limitCount);
  return rows.map(mapSleepLog);
}

export async function getSleepLogByDate(dateKey: string = toDateKey()): Promise<SleepLog | null> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(sleepLogs)
    .where(eq(sleepLogs.dateKey, dateKey))
    .orderBy(desc(sleepLogs.id))
    .limit(1);
  return rows[0] ? mapSleepLog(rows[0]) : null;
}

export async function upsertSleepLog(input: {
  dateKey?: string;
  bedtimeIso?: string | null;
  wakeTimeIso?: string | null;
  durationMinutes: number;
  qualityRating: number;
  wakeCheckinStatus?: SleepLog['wakeCheckinStatus'];
  notes?: string | null;
}): Promise<SleepLog> {
  const db = await getDb();
  const dateKey = input.dateKey ?? toDateKey();
  const existing = await getSleepLogByDate(dateKey);
  const safeDuration = Math.max(0, Math.round(input.durationMinutes));
  const safeQuality = Math.max(1, Math.min(5, Math.round(input.qualityRating)));

  if (existing) {
    const [updated] = await db
      .update(sleepLogs)
      .set({
        bedtimeIso: input.bedtimeIso ?? existing.bedtimeIso,
        wakeTimeIso: input.wakeTimeIso ?? existing.wakeTimeIso,
        durationMinutes: safeDuration > 0 ? safeDuration : existing.durationMinutes,
        qualityRating: safeQuality,
        wakeCheckinStatus: input.wakeCheckinStatus ?? existing.wakeCheckinStatus,
        notes: input.notes !== undefined ? input.notes?.trim() || null : existing.notes,
      })
      .where(eq(sleepLogs.id, existing.id))
      .returning();
    return mapSleepLog(updated);
  }

  const [inserted] = await db
    .insert(sleepLogs)
    .values({
      dateKey,
      bedtimeIso: input.bedtimeIso ?? null,
      wakeTimeIso: input.wakeTimeIso ?? null,
      durationMinutes: safeDuration,
      qualityRating: safeQuality,
      wakeCheckinStatus: input.wakeCheckinStatus ?? 'pending',
      notes: input.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return mapSleepLog(inserted);
}

export async function recordWakeCheckinResponse(
  status: 'awake' | 'snoozed' | 'dismissed',
  dateKey: string = toDateKey()
): Promise<SleepLog> {
  const existing = await getSleepLogByDate(dateKey);
  const nowIso = new Date().toISOString();
  return upsertSleepLog({
    dateKey,
    bedtimeIso: existing?.bedtimeIso ?? null,
    wakeTimeIso: status === 'awake' ? nowIso : existing?.wakeTimeIso ?? null,
    durationMinutes: existing?.durationMinutes ?? 0,
    qualityRating: existing?.qualityRating ?? 3,
    wakeCheckinStatus: status,
    notes: existing?.notes ?? null,
  });
}

export async function deleteSleepLog(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(sleepLogs).where(eq(sleepLogs.id, id));
}
