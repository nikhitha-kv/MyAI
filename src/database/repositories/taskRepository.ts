import { asc, desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { tasks } from '@/database/schema';
import { TaskCategory, TaskItem, TaskPriority, TaskRecurrence } from '@/types';
import { getNextRecurringDueDate } from '@/utils/calculations';
import { toDateKey } from '@/utils/date';

function mapTask(row: typeof tasks.$inferSelect): TaskItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category as TaskCategory,
    dueDate: row.dueDate,
    dueTime: row.dueTime,
    priority: row.priority as TaskPriority,
    notes: row.notes,
    reminderAt: row.reminderAt,
    recurrence: row.recurrence as TaskRecurrence,
    isCompleted: row.isCompleted === 1,
    completedAt: row.completedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getAllTasks(): Promise<TaskItem[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(tasks)
    .orderBy(asc(tasks.isCompleted), asc(tasks.dueDate), desc(tasks.id));
  return rows.map(mapTask);
}

export async function createTask(input: {
  title: string;
  category: TaskCategory;
  dueDate?: string | null;
  dueTime?: string | null;
  priority?: TaskPriority;
  notes?: string | null;
  reminderAt?: string | null;
  recurrence?: TaskRecurrence;
}): Promise<TaskItem> {
  const db = await getDb();
  const now = new Date().toISOString();
  const [inserted] = await db
    .insert(tasks)
    .values({
      title: input.title.trim(),
      category: input.category,
      dueDate: input.dueDate ?? toDateKey(),
      dueTime: input.dueTime ?? null,
      priority: input.priority ?? 'medium',
      notes: input.notes?.trim() || null,
      reminderAt: input.reminderAt ?? null,
      recurrence: input.recurrence ?? 'none',
      isCompleted: 0,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return mapTask(inserted);
}

export async function updateTask(
  id: number,
  patch: Partial<Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const db = await getDb();
  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (patch.title !== undefined) updates.title = patch.title.trim();
  if (patch.category !== undefined) updates.category = patch.category;
  if (patch.dueDate !== undefined) updates.dueDate = patch.dueDate;
  if (patch.dueTime !== undefined) updates.dueTime = patch.dueTime;
  if (patch.priority !== undefined) updates.priority = patch.priority;
  if (patch.notes !== undefined) updates.notes = patch.notes?.trim() || null;
  if (patch.reminderAt !== undefined) updates.reminderAt = patch.reminderAt;
  if (patch.recurrence !== undefined) updates.recurrence = patch.recurrence;
  if (patch.isCompleted !== undefined) {
    updates.isCompleted = patch.isCompleted ? 1 : 0;
    updates.completedAt = patch.isCompleted ? new Date().toISOString() : null;
  }

  await db.update(tasks).set(updates).where(eq(tasks.id, id));
}

export async function toggleTaskComplete(id: number): Promise<TaskItem | null> {
  const db = await getDb();
  const rows = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!rows[0]) return null;

  const existing = mapTask(rows[0]);
  const nextCompleted = !existing.isCompleted;
  const now = new Date().toISOString();

  const [updatedRow] = await db
    .update(tasks)
    .set({
      isCompleted: nextCompleted ? 1 : 0,
      completedAt: nextCompleted ? now : null,
      updatedAt: now,
    })
    .where(eq(tasks.id, id))
    .returning();

  // If completing a recurring task, automatically schedule next occurrence
  if (nextCompleted && existing.recurrence !== 'none') {
    const baseDate = existing.dueDate ?? toDateKey();
    const nextDate = getNextRecurringDueDate(baseDate, existing.recurrence);
    if (nextDate) {
      await db.insert(tasks).values({
        title: existing.title,
        category: existing.category,
        dueDate: nextDate,
        dueTime: existing.dueTime,
        priority: existing.priority,
        notes: existing.notes,
        reminderAt: null,
        recurrence: existing.recurrence,
        isCompleted: 0,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return mapTask(updatedRow);
}

export async function deleteTask(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(tasks).where(eq(tasks.id, id));
}
