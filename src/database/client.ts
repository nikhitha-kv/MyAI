import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';
import { count } from 'drizzle-orm';

import {
  DEFAULT_DASHBOARD_SECTIONS,
  DEFAULT_HABITS_SEED,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PROFILE_VALUES,
} from '@/constants/defaults';
import { STARTER_INDIAN_FOODS } from '@/constants/starterFoods';
import * as schema from './schema';
import { runMigrations } from './migrations';

export const DATABASE_NAME = 'myai.db';

let rawDatabase: SQLite.SQLiteDatabase | null = null;
let drizzleDb: ExpoSQLiteDatabase<typeof schema> | null = null;
let initPromise: Promise<ExpoSQLiteDatabase<typeof schema>> | null = null;

async function seedInitialData(db: ExpoSQLiteDatabase<typeof schema>): Promise<void> {
  const now = new Date().toISOString();

  // 1. User profile singleton (id = 1)
  const profileCount = await db.select({ value: count() }).from(schema.userProfile);
  if ((profileCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.userProfile).values({
      id: 1,
      displayName: DEFAULT_PROFILE_VALUES.displayName,
      heightCm: DEFAULT_PROFILE_VALUES.heightCm,
      startingWeightKg: DEFAULT_PROFILE_VALUES.startingWeightKg,
      currentWeightKg: DEFAULT_PROFILE_VALUES.currentWeightKg,
      firstMilestoneKg: DEFAULT_PROFILE_VALUES.firstMilestoneKg,
      secondMilestoneKg: DEFAULT_PROFILE_VALUES.secondMilestoneKg,
      goalWeightKg: DEFAULT_PROFILE_VALUES.goalWeightKg,
      maintenanceMode: 0,
      themePreference: DEFAULT_PROFILE_VALUES.themePreference,
      language: DEFAULT_PROFILE_VALUES.language,
      wakeReferenceTime: DEFAULT_PROFILE_VALUES.wakeReferenceTime,
      sleepTargetTime: DEFAULT_PROFILE_VALUES.sleepTargetTime,
      workStartTime: DEFAULT_PROFILE_VALUES.workStartTime,
      workEndTime: DEFAULT_PROFILE_VALUES.workEndTime,
      workDays: JSON.stringify(DEFAULT_PROFILE_VALUES.workDays),
      hydrationTargetMl: DEFAULT_PROFILE_VALUES.hydrationTargetMl,
      hydrationPresetsMl: JSON.stringify(DEFAULT_PROFILE_VALUES.hydrationPresetsMl),
      gamificationEnabled: 1,
      reducedMotion: 0,
      menstrualTrackingEnabled: 1,
      lockScreenPrivacy: 1,
      aiCloudEnabled: 0,
      aiModel: DEFAULT_PROFILE_VALUES.aiModel,
      onboardingCompleted: 0,
      dashboardSections: JSON.stringify(DEFAULT_DASHBOARD_SECTIONS),
      createdAt: now,
      updatedAt: now,
    });
  }

  // 2. Wake check-in config singleton (id = 1)
  const wakeCount = await db.select({ value: count() }).from(schema.wakeCheckinConfig);
  if ((wakeCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.wakeCheckinConfig).values({
      id: 1,
      alarmTime: DEFAULT_PROFILE_VALUES.wakeReferenceTime,
      activeDays: JSON.stringify([0, 1, 2, 3, 4, 5, 6]),
      checkinDelayMin: 2,
      followupDelayMin: 5,
      maxFollowups: 2,
      enabled: 1,
      updatedAt: now,
    });
  }

  // 3. Starter Indian food library (insert any new starter foods on upgrade)
  const existingFoods = await db.select({ name: schema.foodItems.name }).from(schema.foodItems);
  const existingNames = new Set(existingFoods.map((f) => f.name.toLowerCase()));
  const missingStarterFoods = STARTER_INDIAN_FOODS.filter(
    (food) => !existingNames.has(food.name.toLowerCase())
  );
  if (missingStarterFoods.length > 0) {
    await db.insert(schema.foodItems).values(
      missingStarterFoods.map((food) => ({
        name: food.name,
        nameTanglish: food.nameTanglish,
        category: food.category,
        defaultPortionLabel: food.defaultPortionLabel,
        caloriesEst: food.caloriesEst,
        carbsGEst: food.carbsGEst,
        proteinGEst: food.proteinGEst,
        fatGEst: food.fatGEst,
        fiberGEst: food.fiberGEst,
        isHomemade: food.isHomemade ? 1 : 0,
        isFavorite: 0,
        isCustom: 0,
        useCount: 0,
        lastUsedAt: null,
        createdAt: now,
      }))
    );
  }

  // 4. Default habits
  const habitCount = await db.select({ value: count() }).from(schema.habits);
  if ((habitCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.habits).values(
      DEFAULT_HABITS_SEED.map((h, idx) => ({
        title: h.title,
        titleTanglish: h.titleTanglish,
        iconName: h.iconName,
        frequency: h.frequency,
        targetDays: JSON.stringify(h.targetDays),
        reminderTime: h.reminderTime,
        isActive: 1,
        sortOrder: idx,
        createdAt: now,
      }))
    );
  }

  // 5. Notification channel preferences
  const prefCount = await db.select({ value: count() }).from(schema.notificationPreferences);
  if ((prefCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.notificationPreferences).values(
      DEFAULT_NOTIFICATION_PREFS.map((pref) => ({
        channelKey: pref.channelKey,
        enabled: pref.enabled ? 1 : 0,
        intervalMinutes: pref.intervalMinutes,
        startTime: pref.startTime,
        endTime: pref.endTime,
        quietStart: pref.quietStart,
        quietEnd: pref.quietEnd,
        activeDays: JSON.stringify(pref.activeDays),
        pauseUntil: null,
        customMessage: pref.customMessage,
        updatedAt: now,
      }))
    );
  }
}

export async function initializeDatabase(): Promise<ExpoSQLiteDatabase<typeof schema>> {
  if (drizzleDb) return drizzleDb;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sqlite = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await sqlite.execAsync('PRAGMA journal_mode = WAL;');
    await sqlite.execAsync('PRAGMA foreign_keys = ON;');
    await sqlite.execAsync('PRAGMA busy_timeout = 5000;');
    await runMigrations(sqlite);

    const db = drizzle(sqlite, { schema });
    await seedInitialData(db);

    rawDatabase = sqlite;
    drizzleDb = db;
    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export async function getDb(): Promise<ExpoSQLiteDatabase<typeof schema>> {
  if (drizzleDb) return drizzleDb;
  return initializeDatabase();
}

export async function getRawDb(): Promise<SQLite.SQLiteDatabase> {
  if (!rawDatabase) {
    await initializeDatabase();
  }
  if (!rawDatabase) {
    throw new Error('SQLite database failed to initialize');
  }
  return rawDatabase;
}

export async function resetAllUserData(): Promise<void> {
  const sqlite = await getRawDb();
  const db = await getDb();

  await sqlite.withExclusiveTransactionAsync(async () => {
    await sqlite.execAsync(`
      DELETE FROM meal_logs;
      DELETE FROM weight_logs;
      DELETE FROM hydration_logs;
      DELETE FROM medicine_logs;
      DELETE FROM medicines;
      DELETE FROM sleep_logs;
      DELETE FROM menstrual_daily_logs;
      DELETE FROM menstrual_cycles;
      DELETE FROM movement_logs;
      DELETE FROM habit_logs;
      DELETE FROM habits;
      DELETE FROM tasks;
      DELETE FROM notification_history;
      DELETE FROM backup_metadata;
      DELETE FROM food_items WHERE is_custom = 1;
      UPDATE food_items SET is_favorite = 0, use_count = 0, last_used_at = NULL;
      DELETE FROM user_profile;
      DELETE FROM wake_checkin_config;
      DELETE FROM notification_preferences;
    `);
  });

  await seedInitialData(db);
}

export async function getDatabaseStorageStats(): Promise<{
  tableCounts: Record<string, number>;
  totalRecords: number;
  pageSizeBytes: number;
  pageCount: number;
  estimatedSizeBytes: number;
}> {
  const sqlite = await getRawDb();
  const tables = [
    'food_items',
    'meal_logs',
    'weight_logs',
    'hydration_logs',
    'medicines',
    'medicine_logs',
    'sleep_logs',
    'menstrual_cycles',
    'menstrual_daily_logs',
    'movement_logs',
    'habits',
    'habit_logs',
    'tasks',
    'notification_history',
    'backup_metadata',
  ];

  const tableCounts: Record<string, number> = {};
  let totalRecords = 0;

  for (const tbl of tables) {
    const row = await sqlite.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM ${tbl}`);
    const cnt = row?.cnt ?? 0;
    tableCounts[tbl] = cnt;
    totalRecords += cnt;
  }

  const pageSizeRow = await sqlite.getFirstAsync<{ page_size: number }>('PRAGMA page_size');
  const pageCountRow = await sqlite.getFirstAsync<{ page_count: number }>('PRAGMA page_count');
  const pageSizeBytes = pageSizeRow?.page_size ?? 4096;
  const pageCount = pageCountRow?.page_count ?? 1;

  return {
    tableCounts,
    totalRecords,
    pageSizeBytes,
    pageCount,
    estimatedSizeBytes: pageSizeBytes * pageCount,
  };
}
