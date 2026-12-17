import { and, desc, eq, gte, lte } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { movementLogs } from '@/database/schema';
import { MovementLog } from '@/types';
import { getLastNDaysKeys, toDateKey } from '@/utils/date';

function mapMovement(row: typeof movementLogs.$inferSelect): MovementLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    status: row.status as MovementLog['status'],
    durationMin: row.durationMin,
    activityLabel: row.activityLabel,
    loggedAt: row.loggedAt,
    createdAt: row.createdAt,
  };
}

export async function addMovementEntry(input: {
  status: 'done' | 'snoozed' | 'skipped';
  durationMin?: number;
  activityLabel?: string | null;
  dateKey?: string;
}): Promise<MovementLog> {
  const db = await getDb();
  const now = new Date().toISOString();
  const [inserted] = await db
    .insert(movementLogs)
    .values({
      dateKey: input.dateKey ?? toDateKey(),
      status: input.status,
      durationMin: input.durationMin ?? (input.status === 'done' ? 5 : 0),
      activityLabel: input.activityLabel?.trim() || null,
      loggedAt: now,
      createdAt: now,
    })
    .returning();
  return mapMovement(inserted);
}

export async function getMovementByDate(dateKey: string = toDateKey()): Promise<MovementLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(movementLogs)
    .where(eq(movementLogs.dateKey, dateKey))
    .orderBy(desc(movementLogs.loggedAt), desc(movementLogs.id));
  return rows.map(mapMovement);
}

export async function getMovementWeeklySummary(
  days: number = 7,
  endDateKey: string = toDateKey()
): Promise<{ dateKey: string; doneCount: number; totalMinutes: number }[]> {
  const db = await getDb();
  const keys = getLastNDaysKeys(days, endDateKey);
  const rows = await db
    .select()
    .from(movementLogs)
    .where(and(gte(movementLogs.dateKey, keys[0]), lte(movementLogs.dateKey, endDateKey)));

  const statsMap = new Map<string, { doneCount: number; totalMinutes: number }>();
  for (const r of rows) {
    if (r.status === 'done') {
      const prev = statsMap.get(r.dateKey) ?? { doneCount: 0, totalMinutes: 0 };
      statsMap.set(r.dateKey, {
        doneCount: prev.doneCount + 1,
        totalMinutes: prev.totalMinutes + r.durationMin,
      });
    }
  }

  return keys.map((k) => ({
    dateKey: k,
    doneCount: statsMap.get(k)?.doneCount ?? 0,
    totalMinutes: statsMap.get(k)?.totalMinutes ?? 0,
  }));
}

export async function deleteMovementEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(movementLogs).where(eq(movementLogs.id, id));
}
