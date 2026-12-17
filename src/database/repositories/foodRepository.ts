import { and, desc, eq, gte, lte, sql } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { foodItems, mealLogs } from '@/database/schema';
import { FoodItem, MealLog, MealType } from '@/types';
import { scaleFoodNutrition } from '@/utils/calculations';
import { toDateKey } from '@/utils/date';

function mapFoodItem(row: typeof foodItems.$inferSelect): FoodItem {
  return {
    id: row.id,
    name: row.name,
    nameTanglish: row.nameTanglish,
    category: row.category as MealType | 'any',
    defaultPortionLabel: row.defaultPortionLabel,
    caloriesEst: row.caloriesEst,
    carbsGEst: row.carbsGEst,
    proteinGEst: row.proteinGEst,
    fatGEst: row.fatGEst,
    fiberGEst: row.fiberGEst,
    isHomemade: row.isHomemade === 1,
    isFavorite: row.isFavorite === 1,
    isCustom: row.isCustom === 1,
    useCount: row.useCount,
    lastUsedAt: row.lastUsedAt,
    createdAt: row.createdAt,
  };
}

function mapMealLog(row: typeof mealLogs.$inferSelect): MealLog {
  return {
    id: row.id,
    dateKey: row.dateKey,
    mealType: row.mealType as MealType,
    foodItemId: row.foodItemId,
    foodName: row.foodName,
    portionLabel: row.portionLabel,
    quantity: row.quantity,
    caloriesEst: row.caloriesEst,
    carbsGEst: row.carbsGEst,
    proteinGEst: row.proteinGEst,
    fatGEst: row.fatGEst,
    fiberGEst: row.fiberGEst,
    isHomemade: row.isHomemade === 1,
    notes: row.notes,
    loggedAt: row.loggedAt,
    createdAt: row.createdAt,
  };
}

export async function getAllFoodItems(): Promise<FoodItem[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(foodItems)
    .orderBy(desc(foodItems.isFavorite), desc(foodItems.useCount), foodItems.name);
  return rows.map(mapFoodItem);
}

export async function createCustomFoodItem(input: {
  name: string;
  nameTanglish?: string | null;
  category: MealType | 'any';
  defaultPortionLabel: string;
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
  isHomemade: boolean;
}): Promise<FoodItem> {
  const db = await getDb();
  const now = new Date().toISOString();
  const [row] = await db
    .insert(foodItems)
    .values({
      name: input.name.trim(),
      nameTanglish: input.nameTanglish?.trim() || null,
      category: input.category,
      defaultPortionLabel: input.defaultPortionLabel.trim() || '1 serving',
      caloriesEst: Math.max(0, input.caloriesEst),
      carbsGEst: Math.max(0, input.carbsGEst),
      proteinGEst: Math.max(0, input.proteinGEst),
      fatGEst: Math.max(0, input.fatGEst),
      fiberGEst: Math.max(0, input.fiberGEst),
      isHomemade: input.isHomemade ? 1 : 0,
      isFavorite: 0,
      isCustom: 1,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
    })
    .returning();
  return mapFoodItem(row);
}

export async function toggleFoodFavorite(foodId: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.select().from(foodItems).where(eq(foodItems.id, foodId));
  if (!rows[0]) return false;
  const nextVal = rows[0].isFavorite === 1 ? 0 : 1;
  await db.update(foodItems).set({ isFavorite: nextVal }).where(eq(foodItems.id, foodId));
  return nextVal === 1;
}

export async function logFoodFromItem(input: {
  food: FoodItem;
  mealType: MealType;
  portionLabel: string;
  quantity: number;
  isHomemade: boolean;
  notes?: string | null;
  dateKey?: string;
}): Promise<MealLog> {
  const db = await getDb();
  const now = new Date().toISOString();
  const dateKey = input.dateKey ?? toDateKey();
  const scaled = scaleFoodNutrition(input.food, input.quantity);

  const [inserted] = await db
    .insert(mealLogs)
    .values({
      dateKey,
      mealType: input.mealType,
      foodItemId: input.food.id,
      foodName: input.food.name,
      portionLabel: input.portionLabel,
      quantity: input.quantity,
      caloriesEst: scaled.caloriesEst,
      carbsGEst: scaled.carbsGEst,
      proteinGEst: scaled.proteinGEst,
      fatGEst: scaled.fatGEst,
      fiberGEst: scaled.fiberGEst,
      isHomemade: input.isHomemade ? 1 : 0,
      notes: input.notes?.trim() || null,
      loggedAt: now,
      createdAt: now,
    })
    .returning();

  await db
    .update(foodItems)
    .set({
      useCount: sql`${foodItems.useCount} + 1`,
      lastUsedAt: now,
    })
    .where(eq(foodItems.id, input.food.id));

  return mapMealLog(inserted);
}

export async function logCustomMealEntry(input: {
  foodName: string;
  mealType: MealType;
  portionLabel: string;
  quantity: number;
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
  isHomemade: boolean;
  notes?: string | null;
  dateKey?: string;
}): Promise<MealLog> {
  const db = await getDb();
  const now = new Date().toISOString();
  const dateKey = input.dateKey ?? toDateKey();
  const [inserted] = await db
    .insert(mealLogs)
    .values({
      dateKey,
      mealType: input.mealType,
      foodItemId: null,
      foodName: input.foodName.trim(),
      portionLabel: input.portionLabel.trim() || '1 serving',
      quantity: input.quantity > 0 ? input.quantity : 1,
      caloriesEst: Math.max(0, Math.round(input.caloriesEst)),
      carbsGEst: Math.max(0, input.carbsGEst),
      proteinGEst: Math.max(0, input.proteinGEst),
      fatGEst: Math.max(0, input.fatGEst),
      fiberGEst: Math.max(0, input.fiberGEst),
      isHomemade: input.isHomemade ? 1 : 0,
      notes: input.notes?.trim() || null,
      loggedAt: now,
      createdAt: now,
    })
    .returning();
  return mapMealLog(inserted);
}

export async function updateMealLogEntry(
  id: number,
  patch: Partial<{
    mealType: MealType;
    portionLabel: string;
    quantity: number;
    caloriesEst: number;
    carbsGEst: number;
    proteinGEst: number;
    fatGEst: number;
    fiberGEst: number;
    isHomemade: boolean;
    notes: string | null;
  }>
): Promise<void> {
  const db = await getDb();
  const updates: Record<string, unknown> = {};
  if (patch.mealType !== undefined) updates.mealType = patch.mealType;
  if (patch.portionLabel !== undefined) updates.portionLabel = patch.portionLabel;
  if (patch.quantity !== undefined) updates.quantity = patch.quantity;
  if (patch.caloriesEst !== undefined) updates.caloriesEst = patch.caloriesEst;
  if (patch.carbsGEst !== undefined) updates.carbsGEst = patch.carbsGEst;
  if (patch.proteinGEst !== undefined) updates.proteinGEst = patch.proteinGEst;
  if (patch.fatGEst !== undefined) updates.fatGEst = patch.fatGEst;
  if (patch.fiberGEst !== undefined) updates.fiberGEst = patch.fiberGEst;
  if (patch.isHomemade !== undefined) updates.isHomemade = patch.isHomemade ? 1 : 0;
  if (patch.notes !== undefined) updates.notes = patch.notes;
  if (Object.keys(updates).length > 0) {
    await db.update(mealLogs).set(updates).where(eq(mealLogs.id, id));
  }
}

export async function deleteMealLogEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(mealLogs).where(eq(mealLogs.id, id));
}

export async function getMealLogsByDate(dateKey: string = toDateKey()): Promise<MealLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(mealLogs)
    .where(eq(mealLogs.dateKey, dateKey))
    .orderBy(desc(mealLogs.loggedAt), desc(mealLogs.id));
  return rows.map(mapMealLog);
}

export async function getMealLogsInRange(
  startDateKey: string,
  endDateKey: string
): Promise<MealLog[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(mealLogs)
    .where(and(gte(mealLogs.dateKey, startDateKey), lte(mealLogs.dateKey, endDateKey)))
    .orderBy(desc(mealLogs.dateKey), desc(mealLogs.loggedAt));
  return rows.map(mapMealLog);
}

export async function repeatPreviousMeal(
  mealType: MealType,
  targetDateKey: string = toDateKey()
): Promise<MealLog[]> {
  const db = await getDb();
  const prevRow = await db
    .select()
    .from(mealLogs)
    .where(and(eq(mealLogs.mealType, mealType), sql`${mealLogs.dateKey} < ${targetDateKey}`))
    .orderBy(desc(mealLogs.dateKey), desc(mealLogs.id))
    .limit(1);

  if (!prevRow[0]) return [];
  const sourceDate = prevRow[0].dateKey;
  const itemsToCopy = await db
    .select()
    .from(mealLogs)
    .where(and(eq(mealLogs.dateKey, sourceDate), eq(mealLogs.mealType, mealType)));

  const now = new Date().toISOString();
  const created: MealLog[] = [];
  for (const item of itemsToCopy) {
    const [inserted] = await db
      .insert(mealLogs)
      .values({
        dateKey: targetDateKey,
        mealType: item.mealType,
        foodItemId: item.foodItemId,
        foodName: item.foodName,
        portionLabel: item.portionLabel,
        quantity: item.quantity,
        caloriesEst: item.caloriesEst,
        carbsGEst: item.carbsGEst,
        proteinGEst: item.proteinGEst,
        fatGEst: item.fatGEst,
        fiberGEst: item.fiberGEst,
        isHomemade: item.isHomemade,
        notes: item.notes,
        loggedAt: now,
        createdAt: now,
      })
      .returning();
    created.push(mapMealLog(inserted));
  }
  return created;
}
