/// <reference types="jest" />
import {
  calculateWeightProgress,
  computeButterflyStage,
  computeDailyRhythmScore,
  getNextRecurringDueDate,
  isTaskOverdue,
  scaleFoodNutrition,
  sumMealMacros,
} from '@/utils/calculations';
import { estimateNutritionFromFoodName } from '@/utils/foodEstimator';
import { MealLog, TaskItem, WeightLog } from '@/types';

describe('Food calculations & portion scaling', () => {
  it('scales nutrition accurately for half and double portions', () => {
    const idli = {
      caloriesEst: 58,
      carbsGEst: 12,
      proteinGEst: 2,
      fatGEst: 0.4,
      fiberGEst: 0.7,
    };

    expect(scaleFoodNutrition(idli, 2)).toEqual({
      caloriesEst: 116,
      carbsGEst: 24,
      proteinGEst: 4,
      fatGEst: 0.8,
      fiberGEst: 1.4,
    });

    expect(scaleFoodNutrition(idli, 0.5)).toEqual({
      caloriesEst: 29,
      carbsGEst: 6,
      proteinGEst: 1,
      fatGEst: 0.2,
      fiberGEst: 0.4,
    });
  });

  it('sums daily meal macros across meals', () => {
    const logs: MealLog[] = [
      {
        id: 1,
        dateKey: '2026-12-17',
        mealType: 'breakfast',
        foodItemId: 1,
        foodName: 'Idli',
        portionLabel: '2 pieces',
        quantity: 2,
        caloriesEst: 116,
        carbsGEst: 24,
        proteinGEst: 4,
        fatGEst: 0.8,
        fiberGEst: 1.4,
        isHomemade: true,
        notes: null,
        loggedAt: '2026-12-17T08:30:00Z',
        createdAt: '2026-12-17T08:30:00Z',
      },
      {
        id: 2,
        dateKey: '2026-12-17',
        mealType: 'lunch',
        foodItemId: 2,
        foodName: 'Sambar',
        portionLabel: '1 cup',
        quantity: 1,
        caloriesEst: 115,
        carbsGEst: 16,
        proteinGEst: 5,
        fatGEst: 3.2,
        fiberGEst: 3.5,
        isHomemade: true,
        notes: null,
        loggedAt: '2026-12-17T13:15:00Z',
        createdAt: '2026-12-17T13:15:00Z',
      },
    ];

    expect(sumMealMacros(logs)).toEqual({
      caloriesEst: 231,
      carbsGEst: 40,
      proteinGEst: 9,
      fatGEst: 4,
      fiberGEst: 4.9,
    });
  });

  it('auto-estimates calories and macros from custom food names without manual entry', () => {
    const paneerMeal = estimateNutritionFromFoodName('Paneer Butter Masala', '1 cup', false);
    expect(paneerMeal.caloriesEst).toBeGreaterThan(250);
    expect(paneerMeal.proteinGEst).toBeGreaterThan(10);
    expect(paneerMeal.matchedKeywords).toContain('paneer');

    const eggRice = estimateNutritionFromFoodName('Egg Fried Rice', '1 plate', true);
    expect(eggRice.proteinGEst).toBeGreaterThan(8);
    expect(eggRice.caloriesEst).toBeGreaterThan(250);
  });
});

describe('Weight journey progress & milestones', () => {
  const sampleLogs: WeightLog[] = [
    {
      id: 1,
      dateKey: '2026-11-18',
      weightKg: 106,
      waistCm: null,
      hipCm: null,
      notes: null,
      loggedAt: '2026-11-18T08:00:00Z',
      createdAt: '2026-11-18T08:00:00Z',
    },
    {
      id: 2,
      dateKey: '2026-12-10',
      weightKg: 101.2,
      waistCm: null,
      hipCm: null,
      notes: null,
      loggedAt: '2026-12-10T08:00:00Z',
      createdAt: '2026-12-10T08:00:00Z',
    },
    {
      id: 3,
      dateKey: '2026-12-17',
      weightKg: 100.4,
      waistCm: null,
      hipCm: null,
      notes: null,
      loggedAt: '2026-12-17T08:00:00Z',
      createdAt: '2026-12-17T08:00:00Z',
    },
  ];

  it('tracks first milestone (80 kg) and weekly/monthly trends', () => {
    const res = calculateWeightProgress({
      startingWeightKg: 106,
      currentWeightKg: 100.4,
      firstMilestoneKg: 80,
      secondMilestoneKg: 65,
      goalWeightKg: 65,
      logs: sampleLogs,
    });

    expect(res.activeTargetKg).toBe(80);
    expect(res.reachedFirstMilestone).toBe(false);
    expect(res.totalChangeKg).toBe(-5.6);
    expect(res.weeklyDeltaKg).toBe(-0.8);
    expect(res.monthlyDeltaKg).toBe(-5.6);
  });

  it('transitions cleanly to second milestone and maintenance mode', () => {
    const stage2 = calculateWeightProgress({
      startingWeightKg: 106,
      currentWeightKg: 78,
      firstMilestoneKg: 80,
      secondMilestoneKg: 65,
      goalWeightKg: 65,
      logs: [],
    });
    expect(stage2.reachedFirstMilestone).toBe(true);
    expect(stage2.activeTargetKg).toBe(65);

    const maint = calculateWeightProgress({
      startingWeightKg: 106,
      currentWeightKg: 64.8,
      firstMilestoneKg: 80,
      secondMilestoneKg: 65,
      goalWeightKg: 65,
      logs: [],
    });
    expect(maint.inMaintenanceRange).toBe(true);
    expect(maint.overallProgressPct).toBe(100);
  });
});

describe('Task recurrence, overdue, rhythm score & butterfly stage', () => {
  it('computes next recurring due dates', () => {
    expect(getNextRecurringDueDate('2026-12-17', 'daily')).toBe('2026-12-18');
    expect(getNextRecurringDueDate('2026-12-17', 'weekly')).toBe('2026-12-24');
    expect(getNextRecurringDueDate('2026-12-17', 'monthly')).toBe('2027-01-17');
    expect(getNextRecurringDueDate('2026-12-17', 'none')).toBeNull();
  });

  it('detects overdue tasks without marking completed tasks overdue', () => {
    const baseTask: TaskItem = {
      id: 1,
      title: 'Refill water bottle',
      category: 'health',
      dueDate: '2026-12-15',
      dueTime: null,
      priority: 'medium',
      notes: null,
      reminderAt: null,
      recurrence: 'none',
      isCompleted: false,
      completedAt: null,
      createdAt: '2026-12-15T08:00:00Z',
      updatedAt: '2026-12-15T08:00:00Z',
    };
    expect(isTaskOverdue(baseTask, '2026-12-17')).toBe(true);
    expect(isTaskOverdue({ ...baseTask, isCompleted: true }, '2026-12-17')).toBe(false);
  });

  it('computes daily rhythm score and butterfly growth stages', () => {
    const score = computeDailyRhythmScore({
      waterMl: 2500,
      waterTargetMl: 2500,
      mealsLoggedCount: 4,
      medicinesTaken: 2,
      medicinesTotal: 2,
      habitsDone: 5,
      habitsTotal: 5,
      movementBreaks: 2,
      tasksCompleted: 3,
    });
    expect(score).toBe(100);
    expect(computeButterflyStage(0)).toBe('initial');
    expect(computeButterflyStage(20)).toBe('growing');
    expect(computeButterflyStage(65)).toBe('blooming');
    expect(computeButterflyStage(140)).toBe('flourishing');
  });
});
