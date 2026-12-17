import { desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { userProfile, weightLogs } from '@/database/schema';
import { WeightLog } from '@/types';
import { toDateKey } from '@/utils/date';

function mapWeightLog(row: typeof weightLogs.$inferSelect): WeightLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    weightKg: row.weightKg,
    waistCm: row.waistCm,
    hipCm: row.hipCm,
    notes: row.notes,
    loggedAt: row.loggedAt,
    createdAt: row.createdAt,
  };
}

export async function getAllWeightLogs(): Promise<WeightLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(weightLogs)
    .orderBy(desc(weightLogs.dateKey), desc(weightLogs.loggedAt), desc(weightLogs.id));
  return rows.map(mapWeightLog);
}

export async function syncCurrentWeightFromLogs(): Promise<void> {
  const db = await getDb();
  const latest = await db
    .select()
    .from(weightLogs)
    .orderBy(desc(weightLogs.dateKey), desc(weightLogs.loggedAt), desc(weightLogs.id))
    .limit(1);
  if (latest[0]) {
    await db
      .update(userProfile)
      .set({ currentWeightKg: latest[0].weightKg, updatedAt: new Date().toISOString() })
      .where(eq(userProfile.id, 1));
  }
}

export async function addWeightEntry(input: {
  weightKg: number;
  dateKey?: string;
  waistCm?: number | null;
  hipCm?: number | null;
  notes?: string | null;
}): Promise<WeightLog> {
  if (!Number.isFinite(input.weightKg) || input.weightKg <= 15 || input.weightKg > 400) {
    throw new Error('Please enter a valid weight in kg');
  }
  const db = await getDb();
  const now = new Date().toISOString();
  const dateKey = input.dateKey ?? toDateKey();
  const roundedWeight = Math.round(input.weightKg * 10) / 10;

  const [inserted] = await db
    .insert(weightLogs)
    .values({
      dateKey,
      weightKg: roundedWeight,
      waistCm: input.waistCm ?? null,
      hipCm: input.hipCm ?? null,
      notes: input.notes?.trim() || null,
      loggedAt: now,
      createdAt: now,
    })
    .returning();

  await syncCurrentWeightFromLogs();
  return mapWeightLog(inserted);
}

export async function updateWeightEntry(
  id: number,
  patch: Partial<{
    weightKg: number;
    dateKey: string;
    waistCm: number | null;
    hipCm: number | null;
    notes: string | null;
  }>
): Promise<void> {
  const db = await getDb();
  const updates: Record<string, unknown> = {};
  if (patch.weightKg !== undefined) updates.weightKg = Math.round(patch.weightKg * 10) / 10;
  if (patch.dateKey !== undefined) updates.dateKey = patch.dateKey;
  if (patch.waistCm !== undefined) updates.waistCm = patch.waistCm;
  if (patch.hipCm !== undefined) updates.hipCm = patch.hipCm;
  if (patch.notes !== undefined) updates.notes = patch.notes?.trim() || null;

  if (Object.keys(updates).length > 0) {
    await db.update(weightLogs).set(updates).where(eq(weightLogs.id, id));
    await syncCurrentWeightFromLogs();
  }
}

export async function deleteWeightEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(weightLogs).where(eq(weightLogs.id, id));
  await syncCurrentWeightFromLogs();
}
