import { and, asc, desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { medicineLogs, medicines } from '@/database/schema';
import {
  Medicine,
  MedicineLog,
  MedicineLogStatus,
  MedicineTimingLabel,
  MedicineWithTodayStatus,
} from '@/types';
import { parseDateKey, toDateKey } from '@/utils/date';

function parseDays(raw: string): number[] {
  try {
    return JSON.parse(raw) as number[];
  } catch {
    return [0, 1, 2, 3, 4, 5, 6];
  }
}

function mapMedicine(row: typeof medicines.$inferSelect): Medicine {
  return {
    id: row.id,
    name: row.name,
    dosageLabel: row.dosageLabel,
    timingLabel: row.timingLabel as MedicineTimingLabel,
    scheduleTime: row.scheduleTime,
    frequency: row.frequency as 'daily' | 'custom_days',
    activeDays: parseDays(row.activeDays),
    startDate: row.startDate,
    endDate: row.endDate,
    instructions: row.instructions,
    isActive: row.isActive === 1,
    isFollowup: row.isFollowup === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapMedicineLog(row: typeof medicineLogs.$inferSelect): MedicineLog {
  return {
    id: row.id,
    medicineId: row.medicineId,
    dateKey: row.dateKey,
    scheduledTime: row.scheduledTime,
    status: row.status as MedicineLogStatus,
    actualTakenAt: row.actualTakenAt,
    snoozeCount: row.snoozeCount,
    snoozedUntil: row.snoozedUntil,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getAllMedicines(): Promise<Medicine[]> {
  const db = await getDb();
  const rows = await db.select().from(medicines).orderBy(asc(medicines.scheduleTime), asc(medicines.name));
  return rows.map(mapMedicine);
}

export function isMedicineScheduledForDate(med: Medicine, dateKey: string): boolean {
  if (!med.isActive) return false;
  if (dateKey < med.startDate) return false;
  if (med.endDate && dateKey > med.endDate) return false;
  if (med.frequency === 'daily') return true;
  const weekday = parseDateKey(dateKey).getDay();
  return med.activeDays.includes(weekday);
}

export async function getMedicinesWithStatusForDate(
  dateKey: string = toDateKey()
): Promise<MedicineWithTodayStatus[]> {
  const db = await getDb();
  const allMeds = await getAllMedicines();
  const scheduled = allMeds.filter((m) => isMedicineScheduledForDate(m, dateKey));
  const logs = await db
    .select()
    .from(medicineLogs)
    .where(eq(medicineLogs.dateKey, dateKey));

  const logByMedId = new Map<number, MedicineLog>();
  for (const row of logs) {
    logByMedId.set(row.medicineId, mapMedicineLog(row));
  }

  return scheduled.map((med) => {
    const todayLog = logByMedId.get(med.id) ?? null;
    return {
      ...med,
      todayLog,
      effectiveStatus: todayLog?.status ?? 'pending',
    };
  });
}

export async function createMedicine(input: {
  name: string;
  dosageLabel?: string | null;
  timingLabel: MedicineTimingLabel;
  scheduleTime: string;
  frequency: 'daily' | 'custom_days';
  activeDays: number[];
  startDate?: string;
  endDate?: string | null;
  instructions?: string | null;
  isFollowup?: boolean;
}): Promise<Medicine> {
  const db = await getDb();
  const now = new Date().toISOString();
  const [inserted] = await db
    .insert(medicines)
    .values({
      name: input.name.trim(),
      dosageLabel: input.dosageLabel?.trim() || null,
      timingLabel: input.timingLabel,
      scheduleTime: input.scheduleTime,
      frequency: input.frequency,
      activeDays: JSON.stringify(input.activeDays),
      startDate: input.startDate ?? toDateKey(),
      endDate: input.endDate || null,
      instructions: input.instructions?.trim() || null,
      isActive: 1,
      isFollowup: input.isFollowup ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return mapMedicine(inserted);
}

export async function updateMedicine(
  id: number,
  patch: Partial<Omit<Medicine, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const db = await getDb();
  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (patch.name !== undefined) updates.name = patch.name.trim();
  if (patch.dosageLabel !== undefined) updates.dosageLabel = patch.dosageLabel?.trim() || null;
  if (patch.timingLabel !== undefined) updates.timingLabel = patch.timingLabel;
  if (patch.scheduleTime !== undefined) updates.scheduleTime = patch.scheduleTime;
  if (patch.frequency !== undefined) updates.frequency = patch.frequency;
  if (patch.activeDays !== undefined) updates.activeDays = JSON.stringify(patch.activeDays);
  if (patch.startDate !== undefined) updates.startDate = patch.startDate;
  if (patch.endDate !== undefined) updates.endDate = patch.endDate;
  if (patch.instructions !== undefined) updates.instructions = patch.instructions?.trim() || null;
  if (patch.isActive !== undefined) updates.isActive = patch.isActive ? 1 : 0;
  if (patch.isFollowup !== undefined) updates.isFollowup = patch.isFollowup ? 1 : 0;

  await db.update(medicines).set(updates).where(eq(medicines.id, id));
}

export async function deleteMedicine(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(medicines).where(eq(medicines.id, id));
}

/**
 * Explicitly records user action on a medicine reminder.
 * Never marks taken automatically when a notification fires.
 */
export async function recordMedicineAction(input: {
  medicineId: number;
  dateKey?: string;
  action: MedicineLogStatus;
  snoozeMinutes?: number;
  notes?: string | null;
}): Promise<MedicineLog> {
  const db = await getDb();
  const dateKey = input.dateKey ?? toDateKey();
  const now = new Date().toISOString();

  const medRows = await db.select().from(medicines).where(eq(medicines.id, input.medicineId));
  if (!medRows[0]) {
    throw new Error('Medicine not found');
  }

  const existing = await db
    .select()
    .from(medicineLogs)
    .where(and(eq(medicineLogs.medicineId, input.medicineId), eq(medicineLogs.dateKey, dateKey)));

  const snoozedUntil =
    input.action === 'snoozed'
      ? new Date(Date.now() + (input.snoozeMinutes ?? 15) * 60_000).toISOString()
      : null;

  if (existing[0]) {
    const prev = existing[0];
    const [updated] = await db
      .update(medicineLogs)
      .set({
        status: input.action,
        actualTakenAt: input.action === 'taken' ? now : prev.actualTakenAt,
        snoozeCount: input.action === 'snoozed' ? prev.snoozeCount + 1 : prev.snoozeCount,
        snoozedUntil,
        notes: input.notes !== undefined ? input.notes : prev.notes,
        updatedAt: now,
      })
      .where(eq(medicineLogs.id, prev.id))
      .returning();
    return mapMedicineLog(updated);
  }

  const [inserted] = await db
    .insert(medicineLogs)
    .values({
      medicineId: input.medicineId,
      dateKey,
      scheduledTime: medRows[0].scheduleTime,
      status: input.action,
      actualTakenAt: input.action === 'taken' ? now : null,
      snoozeCount: input.action === 'snoozed' ? 1 : 0,
      snoozedUntil,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return mapMedicineLog(inserted);
}

export async function markPastUnactedMedicinesMissed(
  todayKey: string = toDateKey()
): Promise<number> {
  const db = await getDb();
  const yesterday = new Date(parseDateKey(todayKey).getTime() - 86_400_000);
  const yesterdayKey = toDateKey(yesterday);
  const allMeds = await getAllMedicines();
  const scheduledYesterday = allMeds.filter((m) => isMedicineScheduledForDate(m, yesterdayKey));
  if (scheduledYesterday.length === 0) return 0;

  const existingLogs = await db
    .select()
    .from(medicineLogs)
    .where(eq(medicineLogs.dateKey, yesterdayKey));
  const loggedMap = new Map(existingLogs.map((l) => [l.medicineId, l]));

  let markedCount = 0;
  for (const med of scheduledYesterday) {
    const existing = loggedMap.get(med.id);
    if (!existing) {
      await recordMedicineAction({
        medicineId: med.id,
        dateKey: yesterdayKey,
        action: 'missed',
      });
      markedCount += 1;
    } else if (existing.status === 'pending' || existing.status === 'snoozed') {
      await recordMedicineAction({
        medicineId: med.id,
        dateKey: yesterdayKey,
        action: 'missed',
      });
      markedCount += 1;
    }
  }
  return markedCount;
}

export async function getMedicineHistory(limitCount: number = 60): Promise<
  (MedicineLog & { medicineName: string; timingLabel: MedicineTimingLabel })[]
> {
  const db = await getDb();
  const rows = await db
    .select({
      log: medicineLogs,
      medicineName: medicines.name,
      timingLabel: medicines.timingLabel,
    })
    .from(medicineLogs)
    .innerJoin(medicines, eq(medicineLogs.medicineId, medicines.id))
    .orderBy(desc(medicineLogs.dateKey), desc(medicineLogs.updatedAt))
    .limit(limitCount);

  return rows.map((r) => ({
    ...mapMedicineLog(r.log),
    medicineName: r.medicineName,
    timingLabel: r.timingLabel as MedicineTimingLabel,
  }));
}
