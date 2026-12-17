import {
  ButterflyStage,
  FoodItem,
  MealLog,
  TaskItem,
  TaskRecurrence,
  WeightLog,
} from '@/types';
import { addDays } from './date';

export interface MacroTotals {
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
}

export function scaleFoodNutrition(
  food: Pick<
    FoodItem,
    'caloriesEst' | 'carbsGEst' | 'proteinGEst' | 'fatGEst' | 'fiberGEst'
  >,
  quantity: number
): MacroTotals {
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  return {
    caloriesEst: Math.round(food.caloriesEst * safeQty),
    carbsGEst: Math.round(food.carbsGEst * safeQty * 10) / 10,
    proteinGEst: Math.round(food.proteinGEst * safeQty * 10) / 10,
    fatGEst: Math.round(food.fatGEst * safeQty * 10) / 10,
    fiberGEst: Math.round(food.fiberGEst * safeQty * 10) / 10,
  };
}

export function sumMealMacros(logs: MealLog[]): MacroTotals {
  return logs.reduce<MacroTotals>(
    (acc, item) => ({
      caloriesEst: Math.round(acc.caloriesEst + item.caloriesEst),
      carbsGEst: Math.round((acc.carbsGEst + item.carbsGEst) * 10) / 10,
      proteinGEst: Math.round((acc.proteinGEst + item.proteinGEst) * 10) / 10,
      fatGEst: Math.round((acc.fatGEst + item.fatGEst) * 10) / 10,
      fiberGEst: Math.round((acc.fiberGEst + item.fiberGEst) * 10) / 10,
    }),
    { caloriesEst: 0, carbsGEst: 0, proteinGEst: 0, fatGEst: 0, fiberGEst: 0 }
  );
}

export interface WeightProgressSummary {
  startingWeightKg: number;
  currentWeightKg: number;
  firstMilestoneKg: number;
  secondMilestoneKg: number;
  goalWeightKg: number;
  totalChangeKg: number;
  overallProgressPct: number;
  activeTargetKg: number;
  activeTargetProgressPct: number;
  reachedFirstMilestone: boolean;
  reachedSecondMilestone: boolean;
  inMaintenanceRange: boolean;
  weeklyDeltaKg: number | null;
  monthlyDeltaKg: number | null;
}

export function calculateWeightProgress(params: {
  startingWeightKg: number;
  currentWeightKg: number;
  firstMilestoneKg: number;
  secondMilestoneKg: number;
  goalWeightKg: number;
  logs: WeightLog[];
}): WeightProgressSummary {
  const {
    startingWeightKg,
    currentWeightKg,
    firstMilestoneKg,
    secondMilestoneKg,
    goalWeightKg,
    logs,
  } = params;

  const totalSpan = Math.max(0.1, startingWeightKg - goalWeightKg);
  const lostSoFar = startingWeightKg - currentWeightKg;
  const overallProgressPct = Math.max(
    0,
    Math.min(100, Math.round((lostSoFar / totalSpan) * 100))
  );

  const reachedFirstMilestone = currentWeightKg <= firstMilestoneKg;
  const reachedSecondMilestone = currentWeightKg <= secondMilestoneKg;
  const inMaintenanceRange = currentWeightKg <= goalWeightKg;

  let activeTargetKg = firstMilestoneKg;
  let segmentStart = startingWeightKg;
  if (reachedFirstMilestone && !reachedSecondMilestone) {
    activeTargetKg = secondMilestoneKg;
    segmentStart = firstMilestoneKg;
  } else if (reachedSecondMilestone) {
    activeTargetKg = goalWeightKg;
    segmentStart = secondMilestoneKg;
  }

  const segmentSpan = Math.max(0.1, segmentStart - activeTargetKg);
  const activeTargetProgressPct = Math.max(
    0,
    Math.min(100, Math.round(((segmentStart - currentWeightKg) / segmentSpan) * 100))
  );

  const sorted = [...logs].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  let weeklyDeltaKg: number | null = null;
  let monthlyDeltaKg: number | null = null;

  if (latest) {
    const weekAgoTarget = addDays(latest.dateKey, -7);
    const monthAgoTarget = addDays(latest.dateKey, -30);

    const weekBase = sorted.find((l) => l.dateKey >= weekAgoTarget && l.dateKey < latest.dateKey);
    if (weekBase) {
      weeklyDeltaKg = Math.round((latest.weightKg - weekBase.weightKg) * 10) / 10;
    }

    const monthBase = sorted.find((l) => l.dateKey >= monthAgoTarget && l.dateKey < latest.dateKey);
    if (monthBase) {
      monthlyDeltaKg = Math.round((latest.weightKg - monthBase.weightKg) * 10) / 10;
    }
  }

  return {
    startingWeightKg,
    currentWeightKg,
    firstMilestoneKg,
    secondMilestoneKg,
    goalWeightKg,
    totalChangeKg: Math.round((currentWeightKg - startingWeightKg) * 10) / 10,
    overallProgressPct,
    activeTargetKg,
    activeTargetProgressPct,
    reachedFirstMilestone,
    reachedSecondMilestone,
    inMaintenanceRange,
    weeklyDeltaKg,
    monthlyDeltaKg,
  };
}

export function getNextRecurringDueDate(
  currentDueDate: string,
  recurrence: TaskRecurrence
): string | null {
  if (recurrence === 'none') return null;
  if (recurrence === 'daily') return addDays(currentDueDate, 1);
  if (recurrence === 'weekly') return addDays(currentDueDate, 7);
  // monthly
  const [y, m, d] = currentDueDate.split('-').map(Number);
  const nextMonth = new Date(y, (m ?? 1), d ?? 1);
  const yr = nextMonth.getFullYear();
  const mo = String(nextMonth.getMonth() + 1).padStart(2, '0');
  const dy = String(nextMonth.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}

export function computeButterflyStage(scorePoints: number): ButterflyStage {
  if (scorePoints >= 120) return 'flourishing';
  if (scorePoints >= 50) return 'blooming';
  if (scorePoints >= 15) return 'growing';
  return 'initial';
}

export function computeDailyRhythmScore(input: {
  waterMl: number;
  waterTargetMl: number;
  mealsLoggedCount: number;
  medicinesTaken: number;
  medicinesTotal: number;
  habitsDone: number;
  habitsTotal: number;
  movementBreaks: number;
  tasksCompleted: number;
}): number {
  let score = 0;
  if (input.waterTargetMl > 0) {
    score += Math.min(25, Math.round((input.waterMl / input.waterTargetMl) * 25));
  }
  score += Math.min(20, input.mealsLoggedCount * 6);
  if (input.medicinesTotal > 0) {
    score += Math.round((input.medicinesTaken / input.medicinesTotal) * 20);
  } else {
    score += 10;
  }
  if (input.habitsTotal > 0) {
    score += Math.round((input.habitsDone / input.habitsTotal) * 20);
  }
  score += Math.min(10, input.movementBreaks * 5);
  score += Math.min(5, input.tasksCompleted * 2);
  return Math.max(0, Math.min(100, score));
}

export function isTaskOverdue(task: TaskItem, todayKey: string): boolean {
  return !task.isCompleted && Boolean(task.dueDate && task.dueDate < todayKey);
}
