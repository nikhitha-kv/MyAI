import { and, gte, lte } from 'drizzle-orm';

import { getDb } from '@/database/client';
import {
  habitLogs,
  hydrationLogs,
  mealLogs,
  medicineLogs,
  menstrualDailyLogs,
  movementLogs,
  sleepLogs,
  tasks,
  weightLogs,
} from '@/database/schema';

export type ActivityTypeFilter =
  | 'all'
  | 'food'
  | 'water'
  | 'medicine'
  | 'weight'
  | 'sleep'
  | 'cycle'
  | 'tasks'
  | 'habits'
  | 'movement';

export interface DayActivitySummary {
  dateKey: string;
  mealsCount: number;
  caloriesEst: number;
  waterMl: number;
  medicinesTaken: number;
  medicinesTotal: number;
  weightKg: number | null;
  sleepMinutes: number;
  hasCycleLog: boolean;
  tasksCompleted: number;
  tasksPending: number;
  habitsCompleted: number;
  movementBreaks: number;
}

export async function getMonthActivityMap(
  year: number,
  monthIndex0: number
): Promise<Map<string, DayActivitySummary>> {
  const db = await getDb();
  const monthStr = String(monthIndex0 + 1).padStart(2, '0');
  const startKey = `${year}-${monthStr}-01`;
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const endKey = `${year}-${monthStr}-${String(daysInMonth).padStart(2, '0')}`;

  const [meals, waters, meds, weights, sleeps, cycles, taskRows, habitRows, moveRows] =
    await Promise.all([
      db
        .select()
        .from(mealLogs)
        .where(and(gte(mealLogs.dateKey, startKey), lte(mealLogs.dateKey, endKey))),
      db
        .select()
        .from(hydrationLogs)
        .where(and(gte(hydrationLogs.dateKey, startKey), lte(hydrationLogs.dateKey, endKey))),
      db
        .select()
        .from(medicineLogs)
        .where(and(gte(medicineLogs.dateKey, startKey), lte(medicineLogs.dateKey, endKey))),
      db
        .select()
        .from(weightLogs)
        .where(and(gte(weightLogs.dateKey, startKey), lte(weightLogs.dateKey, endKey))),
      db
        .select()
        .from(sleepLogs)
        .where(and(gte(sleepLogs.dateKey, startKey), lte(sleepLogs.dateKey, endKey))),
      db
        .select()
        .from(menstrualDailyLogs)
        .where(
          and(
            gte(menstrualDailyLogs.dateKey, startKey),
            lte(menstrualDailyLogs.dateKey, endKey)
          )
        ),
      db
        .select()
        .from(tasks)
        .where(and(gte(tasks.dueDate, startKey), lte(tasks.dueDate, endKey))),
      db
        .select()
        .from(habitLogs)
        .where(and(gte(habitLogs.dateKey, startKey), lte(habitLogs.dateKey, endKey))),
      db
        .select()
        .from(movementLogs)
        .where(and(gte(movementLogs.dateKey, startKey), lte(movementLogs.dateKey, endKey))),
    ]);

  const map = new Map<string, DayActivitySummary>();
  const ensure = (dateKey: string): DayActivitySummary => {
    let entry = map.get(dateKey);
    if (!entry) {
      entry = {
        dateKey,
        mealsCount: 0,
        caloriesEst: 0,
        waterMl: 0,
        medicinesTaken: 0,
        medicinesTotal: 0,
        weightKg: null,
        sleepMinutes: 0,
        hasCycleLog: false,
        tasksCompleted: 0,
        tasksPending: 0,
        habitsCompleted: 0,
        movementBreaks: 0,
      };
      map.set(dateKey, entry);
    }
    return entry;
  };

  for (const m of meals) {
    const s = ensure(m.dateKey);
    s.mealsCount += 1;
    s.caloriesEst += m.caloriesEst;
  }
  for (const w of waters) {
    const s = ensure(w.dateKey);
    s.waterMl += w.amountMl;
  }
  for (const med of meds) {
    const s = ensure(med.dateKey);
    s.medicinesTotal += 1;
    if (med.status === 'taken') s.medicinesTaken += 1;
  }
  for (const wt of weights) {
    const s = ensure(wt.dateKey);
    s.weightKg = wt.weightKg;
  }
  for (const sl of sleeps) {
    const s = ensure(sl.dateKey);
    s.sleepMinutes = sl.durationMinutes;
  }
  for (const cy of cycles) {
    const s = ensure(cy.dateKey);
    if (cy.flowLevel !== 'none' || cy.painLevel > 0 || cy.symptoms !== '[]' || cy.mood) {
      s.hasCycleLog = true;
    }
  }
  for (const t of taskRows) {
    if (!t.dueDate) continue;
    const s = ensure(t.dueDate);
    if (t.isCompleted === 1) s.tasksCompleted += 1;
    else s.tasksPending += 1;
  }
  for (const h of habitRows) {
    if (h.completed === 1) {
      const s = ensure(h.dateKey);
      s.habitsCompleted += 1;
    }
  }
  for (const mv of moveRows) {
    if (mv.status === 'done') {
      const s = ensure(mv.dateKey);
      s.movementBreaks += 1;
    }
  }

  return map;
}
