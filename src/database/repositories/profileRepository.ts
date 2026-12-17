import { eq } from 'drizzle-orm';

import { DEFAULT_DASHBOARD_SECTIONS } from '@/constants/defaults';
import { getDb } from '@/database/client';
import { userProfile } from '@/database/schema';
import { DashboardSectionConfig, LanguageCode, ThemePreference, UserProfile } from '@/types';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProfileRow(row: typeof userProfile.$inferSelect): UserProfile {
  return {
    id: row.id,
    displayName: row.displayName,
    heightCm: row.heightCm,
    startingWeightKg: row.startingWeightKg,
    currentWeightKg: row.currentWeightKg,
    firstMilestoneKg: row.firstMilestoneKg,
    secondMilestoneKg: row.secondMilestoneKg,
    goalWeightKg: row.goalWeightKg,
    maintenanceMode: row.maintenanceMode === 1,
    themePreference: row.themePreference as ThemePreference,
    language: row.language as LanguageCode,
    wakeReferenceTime: row.wakeReferenceTime,
    sleepTargetTime: row.sleepTargetTime,
    workStartTime: row.workStartTime,
    workEndTime: row.workEndTime,
    workDays: safeJsonParse<number[]>(row.workDays, [1, 2, 3, 4, 5]),
    hydrationTargetMl: row.hydrationTargetMl,
    gamificationEnabled: row.gamificationEnabled === 1,
    menstrualTrackingEnabled: row.menstrualTrackingEnabled === 1,
    lockScreenPrivacy: row.lockScreenPrivacy === 1,
    onboardingCompleted: row.onboardingCompleted === 1,
    dashboardSections: safeJsonParse<DashboardSectionConfig[]>(
      row.dashboardSections,
      DEFAULT_DASHBOARD_SECTIONS
    ),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getUserProfile(): Promise<UserProfile> {
  const db = await getDb();
  const rows = await db.select().from(userProfile).where(eq(userProfile.id, 1));
  if (!rows[0]) {
    throw new Error('User profile row missing after database initialization');
  }
  return mapProfileRow(rows[0]);
}

export async function updateUserProfile(
  patch: Partial<Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<UserProfile> {
  const db = await getDb();
  const now = new Date().toISOString();

  const values: Record<string, unknown> = { updatedAt: now };
  if (patch.displayName !== undefined) values.displayName = patch.displayName;
  if (patch.heightCm !== undefined) values.heightCm = patch.heightCm;
  if (patch.startingWeightKg !== undefined) values.startingWeightKg = patch.startingWeightKg;
  if (patch.currentWeightKg !== undefined) values.currentWeightKg = patch.currentWeightKg;
  if (patch.firstMilestoneKg !== undefined) values.firstMilestoneKg = patch.firstMilestoneKg;
  if (patch.secondMilestoneKg !== undefined) values.secondMilestoneKg = patch.secondMilestoneKg;
  if (patch.goalWeightKg !== undefined) values.goalWeightKg = patch.goalWeightKg;
  if (patch.maintenanceMode !== undefined) values.maintenanceMode = patch.maintenanceMode ? 1 : 0;
  if (patch.themePreference !== undefined) values.themePreference = patch.themePreference;
  if (patch.language !== undefined) values.language = patch.language;
  if (patch.wakeReferenceTime !== undefined) values.wakeReferenceTime = patch.wakeReferenceTime;
  if (patch.sleepTargetTime !== undefined) values.sleepTargetTime = patch.sleepTargetTime;
  if (patch.workStartTime !== undefined) values.workStartTime = patch.workStartTime;
  if (patch.workEndTime !== undefined) values.workEndTime = patch.workEndTime;
  if (patch.workDays !== undefined) values.workDays = JSON.stringify(patch.workDays);
  if (patch.hydrationTargetMl !== undefined) values.hydrationTargetMl = patch.hydrationTargetMl;
  if (patch.gamificationEnabled !== undefined) {
    values.gamificationEnabled = patch.gamificationEnabled ? 1 : 0;
  }
  if (patch.menstrualTrackingEnabled !== undefined) {
    values.menstrualTrackingEnabled = patch.menstrualTrackingEnabled ? 1 : 0;
  }
  if (patch.lockScreenPrivacy !== undefined) {
    values.lockScreenPrivacy = patch.lockScreenPrivacy ? 1 : 0;
  }
  if (patch.onboardingCompleted !== undefined) {
    values.onboardingCompleted = patch.onboardingCompleted ? 1 : 0;
  }
  if (patch.dashboardSections !== undefined) {
    values.dashboardSections = JSON.stringify(patch.dashboardSections);
  }

  await db.update(userProfile).set(values).where(eq(userProfile.id, 1));
  return getUserProfile();
}
