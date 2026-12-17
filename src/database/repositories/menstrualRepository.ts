import { desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { menstrualCycles, menstrualDailyLogs } from '@/database/schema';
import { FlowLevel, MenstrualCycle, MenstrualDailyLog, MenstrualMood } from '@/types';
import { addDays, daysBetweenDateKeys, toDateKey } from '@/utils/date';

function parseSymptoms(raw: string): string[] {
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

function mapCycle(row: typeof menstrualCycles.$inferSelect): MenstrualCycle {
  return {
    id: row.id,
    startDate: row.startDate,
    endDate: row.endDate,
    cycleLengthDays: row.cycleLengthDays,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapDailyLog(row: typeof menstrualDailyLogs.$inferSelect): MenstrualDailyLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    cycleId: row.cycleId,
    flowLevel: row.flowLevel as FlowLevel,
    painLevel: row.painLevel,
    mood: (row.mood as MenstrualMood | null) ?? null,
    symptoms: parseSymptoms(row.symptoms),
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getAllMenstrualCycles(): Promise<MenstrualCycle[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(menstrualCycles)
    .orderBy(desc(menstrualCycles.startDate), desc(menstrualCycles.id));
  return rows.map(mapCycle);
}

export async function addOrUpdateMenstrualCycle(input: {
  id?: number;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
}): Promise<MenstrualCycle> {
  const db = await getDb();
  const now = new Date().toISOString();

  // Recompute cycle length based on previous cycle start date when available
  const existingCycles = await getAllMenstrualCycles();
  const prevCycle = existingCycles.find((c) => c.startDate < input.startDate && c.id !== input.id);
  const cycleLengthDays = prevCycle
    ? Math.max(1, daysBetweenDateKeys(prevCycle.startDate, input.startDate))
    : null;

  if (input.id) {
    const [updated] = await db
      .update(menstrualCycles)
      .set({
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        cycleLengthDays,
        notes: input.notes?.trim() || null,
        updatedAt: now,
      })
      .where(eq(menstrualCycles.id, input.id))
      .returning();
    return mapCycle(updated);
  }

  const [inserted] = await db
    .insert(menstrualCycles)
    .values({
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      cycleLengthDays,
      notes: input.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return mapCycle(inserted);
}

export async function deleteMenstrualCycle(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(menstrualCycles).where(eq(menstrualCycles.id, id));
}

export async function getAllMenstrualDailyLogs(
  limitCount: number = 90
): Promise<MenstrualDailyLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(menstrualDailyLogs)
    .orderBy(desc(menstrualDailyLogs.dateKey))
    .limit(limitCount);
  return rows.map(mapDailyLog);
}

export async function upsertMenstrualDailyLog(input: {
  dateKey?: string;
  flowLevel: FlowLevel;
  painLevel: number;
  mood: MenstrualMood | null;
  symptoms: string[];
  notes?: string | null;
}): Promise<MenstrualDailyLog> {
  const db = await getDb();
  const dateKey = input.dateKey ?? toDateKey();
  const now = new Date().toISOString();

  const existing = await db
    .select()
    .from(menstrualDailyLogs)
    .where(eq(menstrualDailyLogs.dateKey, dateKey));

  const safePain = Math.max(0, Math.min(5, Math.round(input.painLevel)));

  if (existing[0]) {
    const [updated] = await db
      .update(menstrualDailyLogs)
      .set({
        flowLevel: input.flowLevel,
        painLevel: safePain,
        mood: input.mood,
        symptoms: JSON.stringify(input.symptoms),
        notes: input.notes?.trim() || null,
        updatedAt: now,
      })
      .where(eq(menstrualDailyLogs.id, existing[0].id))
      .returning();
    return mapDailyLog(updated);
  }

  const [inserted] = await db
    .insert(menstrualDailyLogs)
    .values({
      dateKey,
      cycleId: null,
      flowLevel: input.flowLevel,
      painLevel: safePain,
      mood: input.mood,
      symptoms: JSON.stringify(input.symptoms),
      notes: input.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return mapDailyLog(inserted);
}

export interface CycleInsightEstimate {
  averageCycleDays: number | null;
  shortestCycleDays: number | null;
  longestCycleDays: number | null;
  isIrregular: boolean;
  estimatedNextStartDate: string | null;
  estimatedNextWindowEnd: string | null;
}

/**
 * Computes conservative, irregular-cycle-friendly cycle estimates.
 * Clearly labeled as estimates only — never for clinical diagnosis or contraception.
 */
export function computeCycleEstimate(cycles: MenstrualCycle[]): CycleInsightEstimate {
  const validLengths = cycles
    .map((c) => c.cycleLengthDays)
    .filter((len): len is number => typeof len === 'number' && len >= 15 && len <= 120);

  if (cycles.length === 0) {
    return {
      averageCycleDays: null,
      shortestCycleDays: null,
      longestCycleDays: null,
      isIrregular: false,
      estimatedNextStartDate: null,
      estimatedNextWindowEnd: null,
    };
  }

  const latestStart = cycles[0].startDate;
  if (validLengths.length === 0) {
    return {
      averageCycleDays: null,
      shortestCycleDays: null,
      longestCycleDays: null,
      isIrregular: false,
      estimatedNextStartDate: null,
      estimatedNextWindowEnd: null,
    };
  }

  const avg = Math.round(validLengths.reduce((a, b) => a + b, 0) / validLengths.length);
  const shortest = Math.min(...validLengths);
  const longest = Math.max(...validLengths);
  const isIrregular = longest - shortest >= 8 || avg < 21 || avg > 35;

  return {
    averageCycleDays: avg,
    shortestCycleDays: shortest,
    longestCycleDays: longest,
    isIrregular,
    estimatedNextStartDate: addDays(latestStart, shortest),
    estimatedNextWindowEnd: addDays(latestStart, longest),
  };
}
