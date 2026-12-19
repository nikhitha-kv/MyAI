/// <reference types="jest" />
import { computeCycleEstimate } from '@/database/repositories/menstrualRepository';
import { validateBackupJson } from '@/features/backup/backupService';
import {
  answerPersonalQuestion,
  generateDeterministicInsights,
} from '@/features/insights/insightEngine';
import { getTranslations } from '@/localization/translations';
import { resolveThemeId } from '@/theme/ThemeProvider';
import { DEFAULT_DASHBOARD_SECTIONS } from '@/constants/defaults';
import { MenstrualCycle, UserProfile } from '@/types';

const sampleProfile: UserProfile = {
  id: 1,
  displayName: 'Ananya',
  heightCm: 164,
  startingWeightKg: 106,
  currentWeightKg: 101,
  firstMilestoneKg: 80,
  secondMilestoneKg: 65,
  goalWeightKg: 65,
  maintenanceMode: false,
  themePreference: 'pastel_green',
  language: 'tanglish',
  wakeReferenceTime: '07:30',
  sleepTargetTime: '22:30',
  workStartTime: '09:30',
  workEndTime: '18:30',
  workDays: [1, 2, 3, 4, 5],
  hydrationTargetMl: 2500,
  hydrationPresetsMl: [15, 30, 50, 100, 250],
  gamificationEnabled: true,
  reducedMotion: false,
  menstrualTrackingEnabled: true,
  lockScreenPrivacy: true,
  aiCloudEnabled: false,
  aiModel: 'qwen/qwen3.8-flash',
  onboardingCompleted: true,
  dashboardSections: DEFAULT_DASHBOARD_SECTIONS,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-17T00:00:00Z',
};

describe('Insights, Menstrual estimates, Themes, Localization & Backup validation', () => {
  it('resolves all four MyAI 2.0 themes, legacy migrations, and system fallback', () => {
    expect(resolveThemeId('pastel_dream', 'light')).toBe('pastel_dream');
    expect(resolveThemeId('mixed_pastel', 'light')).toBe('pastel_dream');
    expect(resolveThemeId('lavender_peach', 'light')).toBe('pastel_dream');
    expect(resolveThemeId('pastel_green', 'dark')).toBe('pastel_dream');
    expect(resolveThemeId('dark_aqua', 'light')).toBe('dark_aqua');
    expect(resolveThemeId('butterfly_garden', 'dark')).toBe('butterfly_garden');
    expect(resolveThemeId('galaxy', 'light')).toBe('galaxy');
    expect(resolveThemeId('system', 'dark')).toBe('galaxy');
    expect(resolveThemeId('system', 'light')).toBe('pastel_dream');
  });

  it('provides friendly non-judgmental English and Tanglish strings', () => {
    const tanglish = getTranslations('tanglish');
    const en = getTranslations('en');
    expect(tanglish.prompts.waterQuestion).toBe('Konjam water kudichacha?');
    expect(tanglish.prompts.morningWake).toBe('Good morning! Ezhundhutiya?');
    expect(en.prompts.waterQuestion).toBe('Had some water yet?');
  });

  it('computes irregular-cycle-friendly estimates without asserting regularity', () => {
    const cycles: MenstrualCycle[] = [
      {
        id: 2,
        startDate: '2026-12-10',
        endDate: '2026-12-15',
        cycleLengthDays: 42,
        notes: null,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 1,
        startDate: '2026-10-29',
        endDate: '2026-11-03',
        cycleLengthDays: 31,
        notes: null,
        createdAt: '2026-10-29T00:00:00Z',
        updatedAt: '2026-10-29T00:00:00Z',
      },
    ];
    const est = computeCycleEstimate(cycles);
    expect(est.isIrregular).toBe(true);
    expect(est.shortestCycleDays).toBe(31);
    expect(est.longestCycleDays).toBe(42);
    expect(est.estimatedNextStartDate).toBe('2027-01-10');
  });

  it('generates grounded insights and honestly states missing food data', () => {
    const insights = generateDeterministicInsights({
      profile: sampleProfile,
      todayKey: '2026-12-17',
      todayWaterMl: 1800,
      yesterdayWaterMl: 1200,
      todayMeals: [],
      weekMeals: [],
      weightLogs: [],
      medicinesToday: [],
      medicineHistoryCount: 0,
      sleepLogs: [],
      todayMovement: [],
      habitsToday: [],
      tasks: [],
    });
    expect(insights.some((i) => i.message.includes('1800 ml'))).toBe(true);

    const foodReply = answerPersonalQuestion('How was my food today?', {
      profile: sampleProfile,
      todayKey: '2026-12-17',
      todayWaterMl: 1800,
      yesterdayWaterMl: 1200,
      todayMeals: [],
      weekMeals: [],
      weightLogs: [],
      medicinesToday: [],
      medicineHistoryCount: 0,
      sleepLogs: [],
      todayMovement: [],
      habitsToday: [],
      tasks: [],
      weeklyWaterTotalMl: 1800,
      weeklyWaterDaysLogged: 1,
      medicineHistorySummary: [],
    });
    expect(foodReply).toContain('have not logged any meals yet');
  });

  it('validates backup JSON format, schema version, and duplicate IDs', () => {
    const invalidJson = validateBackupJson('{bad-json');
    expect(invalidJson.valid).toBe(false);

    const badSchema = validateBackupJson(
      JSON.stringify({
        format: 'myai-backup-v1',
        schemaVersion: 99,
        exportedAt: '2026-12-17T00:00:00Z',
        tables: {},
      })
    );
    expect(badSchema.valid).toBe(false);

    const withDupes = validateBackupJson(
      JSON.stringify({
        format: 'myai-backup-v1',
        schemaVersion: 1,
        exportedAt: '2026-12-17T00:00:00Z',
        tables: {
          hydration_logs: [
            { id: 1, date_key: '2026-12-17', amount_ml: 250 },
            { id: 1, date_key: '2026-12-17', amount_ml: 500 },
          ],
        },
      })
    );
    expect(withDupes.valid).toBe(true);
    expect(withDupes.duplicateCount).toBe(1);
    expect(withDupes.tableCounts.hydration_logs).toBe(2);
  });
});
