import { and, desc, eq, gte, lte, sql } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { hydrationLogs } from '@/database/schema';
import { HydrationLog } from '@/types';
import { getLastNDaysKeys, toDateKey } from '@/utils/date';

function mapHydration(row: typeof hydrationLogs.$inferSelect): HydrationLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    amountMl: row.amountMl,
    loggedAt: row.loggedAt,
    createdAt: row.createdAt,
  };
}

export async function addHydrationEntry(
  amountMl: number,
  dateKey: string = toDateKey(),
  loggedAt: string = new Date().toISOString()
): Promise<HydrationLog> {
  if (!Number.isFinite(amountMl) || amountMl <= 0) {
    throw new Error('Water amount must be greater than 0 ml');
  }
  const db = await getDb();
  const now = new Date().toISOString();
  const [inserted] = await db
    .insert(hydrationLogs)
    .values({
      dateKey,
      amountMl: Math.round(amountMl),
      loggedAt,
      createdAt: now,
    })
    .returning();
  return mapHydration(inserted);
}

export async function updateHydrationEntry(id: number, amountMl: number): Promise<void> {
  if (!Number.isFinite(amountMl) || amountMl <= 0) {
    throw new Error('Water amount must be greater than 0 ml');
  }
  const db = await getDb();
  await db
    .update(hydrationLogs)
    .set({ amountMl: Math.round(amountMl) })
    .where(eq(hydrationLogs.id, id));
}

export async function deleteHydrationEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(hydrationLogs).where(eq(hydrationLogs.id, id));
}

export async function undoLastHydrationEntry(dateKey: string = toDateKey()): Promise<boolean> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(hydrationLogs)
    .where(eq(hydrationLogs.dateKey, dateKey))
    .orderBy(desc(hydrationLogs.id))
    .limit(1);
  if (!rows[0]) return false;
  await db.delete(hydrationLogs).where(eq(hydrationLogs.id, rows[0].id));
  return true;
}

export async function getHydrationByDate(dateKey: string = toDateKey()): Promise<HydrationLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(hydrationLogs)
    .where(eq(hydrationLogs.dateKey, dateKey))
    .orderBy(desc(hydrationLogs.loggedAt), desc(hydrationLogs.id));
  return rows.map(mapHydration);
}

export async function getHydrationTotalForDate(dateKey: string = toDateKey()): Promise<number> {
  const db = await getDb();
  const rows = await db
    .select({ total: sql<number>`COALESCE(SUM(${hydrationLogs.amountMl}), 0)` })
    .from(hydrationLogs)
    .where(eq(hydrationLogs.dateKey, dateKey));
  return Number(rows[0]?.total ?? 0);
}

export async function getHydrationDailyTotals(
  days: number = 7,
  endDateKey: string = toDateKey()
): Promise<{ dateKey: string; totalMl: number }[]> {
  const db = await getDb();
  const keys = getLastNDaysKeys(days, endDateKey);
  const startKey = keys[0];

  const rows = await db
    .select({
      dateKey: hydrationLogs.dateKey,
      total: sql<number>`COALESCE(SUM(${hydrationLogs.amountMl}), 0)`,
    })
    .from(hydrationLogs)
    .where(and(gte(hydrationLogs.dateKey, startKey), lte(hydrationLogs.dateKey, endDateKey)))
    .groupBy(hydrationLogs.dateKey);

  const map = new Map<string, number>();
  for (const r of rows) {
    map.set(r.dateKey, Number(r.total ?? 0));
  }

  return keys.map((k) => ({ dateKey: k, totalMl: map.get(k) ?? 0 }));
}
