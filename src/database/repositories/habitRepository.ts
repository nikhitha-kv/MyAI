import { and, asc, eq, gte, lte } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { habitLogs, habits } from '@/database/schema';
import { Habit, HabitWithStatus } from '@/types';
import { addDays, toDateKey } from '@/utils/date';

function parseDays(raw: string): number[] {
  try {
    return JSON.parse(raw) as number[];
  } catch {
    return [0, 1, 2, 3, 4, 5, 6];
  }
}

function mapHabit(row: typeof habits.$inferSelect): Habit {
  return {
    id: row.id,
    title: row.title,
    titleTanglish: row.titleTanglish,
    iconName: row.iconName,
    frequency: row.frequency as 'daily' | 'weekly',
    targetDays: parseDays(row.targetDays),
    reminderTime: row.reminderTime,
    isActive: row.isActive === 1,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
  };
}

export async function getAllHabits(): Promise<Habit[]> {
  const db = await getDb();
  const rows = await db.select().from(habits).orderBy(asc(habits.sortOrder), asc(habits.id));
  return rows.map(mapHabit);
}

export async function getHabitsWithStatusForDate(
  dateKey: string = toDateKey()
): Promise<HabitWithStatus[]> {
  const db = await getDb();
  const allHabits = await getAllHabits();
  const weekStart = addDays(dateKey, -6);

  const logs = await db
    .select()
    .from(habitLogs)
    .where(and(gte(habitLogs.dateKey, weekStart), lte(habitLogs.dateKey, dateKey)));

  const allCompletedLogs = await db
    .select()
    .from(habitLogs)
    .where(eq(habitLogs.completed, 1));

  return allHabits
    .filter((h) => h.isActive)
    .map((habit) => {
      const completedToday = logs.some(
        (l) => l.habitId === habit.id && l.dateKey === dateKey && l.completed === 1
      );
      const weeklyCount = logs.filter(
        (l) => l.habitId === habit.id && l.completed === 1
      ).length;
      const totalCompleted = allCompletedLogs.filter((l) => l.habitId === habit.id).length;

      return {
        ...habit,
        completedToday,
        weeklyCount,
        totalCompleted,
      };
    });
}

export async function toggleHabitForDate(
  habitId: number,
  dateKey: string = toDateKey()
): Promise<boolean> {
  const db = await getDb();
  const existing = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.dateKey, dateKey)));

  const now = new Date().toISOString();
  if (existing[0]) {
    const nextVal = existing[0].completed === 1 ? 0 : 1;
    await db
      .update(habitLogs)
      .set({
        completed: nextVal,
        completedAt: nextVal === 1 ? now : null,
      })
      .where(eq(habitLogs.id, existing[0].id));
    return nextVal === 1;
  }

  await db.insert(habitLogs).values({
    habitId,
    dateKey,
    completed: 1,
    completedAt: now,
    notes: null,
  });
  return true;
}

export async function createHabit(input: {
  title: string;
  titleTanglish?: string | null;
  iconName?: string;
  frequency: 'daily' | 'weekly';
  targetDays: number[];
  reminderTime?: string | null;
}): Promise<Habit> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await getAllHabits();
  const [inserted] = await db
    .insert(habits)
    .values({
      title: input.title.trim(),
      titleTanglish: input.titleTanglish?.trim() || null,
      iconName: input.iconName ?? 'sparkles-outline',
      frequency: input.frequency,
      targetDays: JSON.stringify(input.targetDays),
      reminderTime: input.reminderTime || null,
      isActive: 1,
      sortOrder: existing.length,
      createdAt: now,
    })
    .returning();
  return mapHabit(inserted);
}

export async function updateHabit(
  id: number,
  patch: Partial<Omit<Habit, 'id' | 'createdAt'>>
): Promise<void> {
  const db = await getDb();
  const updates: Record<string, unknown> = {};
  if (patch.title !== undefined) updates.title = patch.title.trim();
  if (patch.titleTanglish !== undefined) updates.titleTanglish = patch.titleTanglish?.trim() || null;
  if (patch.iconName !== undefined) updates.iconName = patch.iconName;
  if (patch.frequency !== undefined) updates.frequency = patch.frequency;
  if (patch.targetDays !== undefined) updates.targetDays = JSON.stringify(patch.targetDays);
  if (patch.reminderTime !== undefined) updates.reminderTime = patch.reminderTime;
  if (patch.isActive !== undefined) updates.isActive = patch.isActive ? 1 : 0;
  if (patch.sortOrder !== undefined) updates.sortOrder = patch.sortOrder;

  if (Object.keys(updates).length > 0) {
    await db.update(habits).set(updates).where(eq(habits.id, id));
  }
}

export async function deleteHabit(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(habits).where(eq(habits.id, id));
}
