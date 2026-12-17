import {
  HabitWithStatus,
  LanguageCode,
  MealLog,
  MedicineWithTodayStatus,
  MovementLog,
  SleepLog,
  TaskItem,
  UserProfile,
  WeightLog,
} from '@/types';
import { calculateWeightProgress, sumMealMacros } from '@/utils/calculations';
import { addDays, formatDisplayDate } from '@/utils/date';

export interface PersonalInsightItem {
  id: string;
  category: 'hydration' | 'food' | 'tasks' | 'sleep' | 'weight' | 'movement' | 'habits';
  message: string;
  tone: 'positive' | 'gentle';
}

export interface InsightContextData {
  profile: UserProfile;
  todayKey: string;
  todayWaterMl: number;
  yesterdayWaterMl: number;
  todayMeals: MealLog[];
  weekMeals: MealLog[];
  weightLogs: WeightLog[];
  medicinesToday: MedicineWithTodayStatus[];
  medicineHistoryCount: number;
  sleepLogs: SleepLog[];
  todayMovement: MovementLog[];
  habitsToday: HabitWithStatus[];
  tasks: TaskItem[];
}

export function generateDeterministicInsights(ctx: InsightContextData): PersonalInsightItem[] {
  const insights: PersonalInsightItem[] = [];
  const lang: LanguageCode = ctx.profile.language;

  // 1. Hydration comparison (today vs yesterday)
  if (ctx.todayWaterMl > 0 || ctx.yesterdayWaterMl > 0) {
    if (ctx.todayWaterMl >= ctx.profile.hydrationTargetMl) {
      insights.push({
        id: 'water-goal',
        category: 'hydration',
        tone: 'positive',
        message:
          lang === 'tanglish'
            ? `You reached ${ctx.todayWaterMl} ml of water today — daily target achieved!`
            : `You reached ${ctx.todayWaterMl} ml of water today, meeting your daily target.`,
      });
    } else if (ctx.todayWaterMl > ctx.yesterdayWaterMl && ctx.yesterdayWaterMl > 0) {
      insights.push({
        id: 'water-up',
        category: 'hydration',
        tone: 'positive',
        message: `You logged more water today (${ctx.todayWaterMl} ml) than yesterday (${ctx.yesterdayWaterMl} ml).`,
      });
    } else if (ctx.todayWaterMl < ctx.profile.hydrationTargetMl * 0.4) {
      insights.push({
        id: 'water-gentle',
        category: 'hydration',
        tone: 'gentle',
        message:
          lang === 'tanglish'
            ? `Konjam water kudichacha? You've logged ${ctx.todayWaterMl} ml so far today.`
            : `You have logged ${ctx.todayWaterMl} ml of water so far today — a small sip helps.`,
      });
    }
  }

  // 2. Breakfast consistency this week
  const breakfastDays = new Set(
    ctx.weekMeals.filter((m) => m.mealType === 'breakfast').map((m) => m.dateKey)
  );
  if (breakfastDays.size >= 4) {
    insights.push({
      id: 'breakfast-consistent',
      category: 'food',
      tone: 'positive',
      message: `You have been consistent with breakfast on ${breakfastDays.size} days this week.`,
    });
  } else if (ctx.todayMeals.length > 0) {
    const macros = sumMealMacros(ctx.todayMeals);
    insights.push({
      id: 'food-logged-today',
      category: 'food',
      tone: 'positive',
      message: `You logged ${ctx.todayMeals.length} food ${ctx.todayMeals.length === 1 ? 'item' : 'items'} today (~${macros.caloriesEst} kcal estimated).`,
    });
  }

  // 3. Pending tasks today
  const pendingToday = ctx.tasks.filter(
    (t) => !t.isCompleted && (!t.dueDate || t.dueDate <= ctx.todayKey)
  );
  if (pendingToday.length >= 3) {
    insights.push({
      id: 'tasks-pending',
      category: 'tasks',
      tone: 'gentle',
      message: `You have ${pendingToday.length} pending tasks for today. One step at a time.`,
    });
  } else if (pendingToday.length === 0 && ctx.tasks.some((t) => t.isCompleted)) {
    insights.push({
      id: 'tasks-clear',
      category: 'tasks',
      tone: 'positive',
      message: 'All of your scheduled tasks for today are checked off!',
    });
  }

  // 4. Sleep schedule variation this week
  const recentSleeps = ctx.sleepLogs.filter((s) => s.durationMinutes > 0).slice(0, 7);
  if (recentSleeps.length >= 3) {
    const durations = recentSleeps.map((s) => s.durationMinutes);
    const minD = Math.min(...durations);
    const maxD = Math.max(...durations);
    if (maxD - minD >= 90) {
      insights.push({
        id: 'sleep-varied',
        category: 'sleep',
        tone: 'gentle',
        message: `Your sleep duration has varied between ${(minD / 60).toFixed(1)}h and ${(maxD / 60).toFixed(1)}h this week.`,
      });
    } else {
      const avgH = (durations.reduce((a, b) => a + b, 0) / durations.length / 60).toFixed(1);
      insights.push({
        id: 'sleep-steady',
        category: 'sleep',
        tone: 'positive',
        message: `Your recent sleep schedule looks steady, averaging about ${avgH} hours.`,
      });
    }
  }

  // 5. Weight trend (never judge individual fluctuations)
  if (ctx.weightLogs.length >= 2) {
    const summary = calculateWeightProgress({
      startingWeightKg: ctx.profile.startingWeightKg,
      currentWeightKg: ctx.profile.currentWeightKg,
      firstMilestoneKg: ctx.profile.firstMilestoneKg,
      secondMilestoneKg: ctx.profile.secondMilestoneKg,
      goalWeightKg: ctx.profile.goalWeightKg,
      logs: ctx.weightLogs,
    });
    if (summary.monthlyDeltaKg !== null && summary.monthlyDeltaKg !== 0) {
      insights.push({
        id: 'weight-trend',
        category: 'weight',
        tone: 'positive',
        message: `Your weight trend over the past month shows a ${summary.monthlyDeltaKg > 0 ? '+' : ''}${summary.monthlyDeltaKg} kg change across logged entries.`,
      });
    }
  }

  // 6. Movement breaks
  const doneBreaks = ctx.todayMovement.filter((m) => m.status === 'done').length;
  if (doneBreaks > 0) {
    insights.push({
      id: 'movement-done',
      category: 'movement',
      tone: 'positive',
      message: `You completed ${doneBreaks} movement ${doneBreaks === 1 ? 'break' : 'breaks'} today. Gentle movement adds up!`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: 'welcome-gentle',
      category: 'habits',
      tone: 'gentle',
      message:
        lang === 'tanglish'
          ? 'One step at a time — log water, a meal, or a habit whenever you feel ready.'
          : 'One step at a time — log water, a meal, or a habit whenever you feel ready.',
    });
  }

  return insights;
}

export const ON_DEMAND_QUESTIONS = [
  'How was my day?',
  'How was my food today?',
  'What can I eat tomorrow to make my meals more balanced?',
  'How much water did I drink this week?',
  'What tasks are pending?',
  'How has my weight changed this month?',
  'Show my medicine history.',
] as const;

/**
 * Strictly grounded Q&A responder using actual stored SQLite data.
 * Never fabricates logs, never gives medical advice or restrictive diet commands.
 */
export function answerPersonalQuestion(
  question: string,
  ctx: InsightContextData & {
    weeklyWaterTotalMl: number;
    weeklyWaterDaysLogged: number;
    medicineHistorySummary: string[];
  }
): string {
  const q = question.toLowerCase();

  if (q.includes('food today') || q.includes('eat today') || q.includes('meals today')) {
    if (ctx.todayMeals.length === 0) {
      return 'You have not logged any meals yet for today. Whenever you log breakfast, lunch, snacks, or dinner, I can summarize your estimated intake.';
    }
    const macros = sumMealMacros(ctx.todayMeals);
    const homemadeCount = ctx.todayMeals.filter((m) => m.isHomemade).length;
    const mealTypes = [...new Set(ctx.todayMeals.map((m) => m.mealType))];
    return (
      `Today (${formatDisplayDate(ctx.todayKey)}) you logged ${ctx.todayMeals.length} items across ${mealTypes.join(', ')} ` +
      `(${homemadeCount} homemade). Estimated totals: ~${macros.caloriesEst} kcal, ` +
      `${macros.carbsGEst}g carbs, ${macros.proteinGEst}g protein, ${macros.fatGEst}g fat, and ${macros.fiberGEst}g fiber. ` +
      `(Note: household estimates only.)`
    );
  }

  if (q.includes('eat tomorrow') || q.includes('more balanced')) {
    if (ctx.weekMeals.length === 0 && ctx.todayMeals.length === 0) {
      return 'I do not have enough meal logs yet to tailor tomorrow’s balance. In general, pairing familiar staples like idli, dosa, or chapathi with protein (sambar, sundal, eggs, fish, chicken, or curd) and vegetable poriyal helps balance meals gently.';
    }
    const referenceMeals = ctx.todayMeals.length > 0 ? ctx.todayMeals : ctx.weekMeals;
    const macros = sumMealMacros(referenceMeals);
    const daysCount = Math.max(1, new Set(referenceMeals.map((m) => m.dateKey)).size);
    const avgProtein = Math.round(macros.proteinGEst / daysCount);
    const avgFiber = Math.round(macros.fiberGEst / daysCount);
    const suggestions: string[] = [];

    if (avgProtein < 45) {
      suggestions.push(
        `Your recent logs average ~${avgProtein}g estimated protein/day. Adding a side of sambar, boiled egg, sundal, fish curry, chicken, or curd can gently boost fullness.`
      );
    }
    if (avgFiber < 15) {
      suggestions.push(
        `Your logged fiber averages ~${avgFiber}g/day. Including a cup of vegetable poriyal, kootu, or fresh seasonal fruits tomorrow adds gentle fiber.`
      );
    }
    if (!referenceMeals.some((m) => m.mealType === 'breakfast')) {
      suggestions.push('Starting with an easy breakfast like 2 idlis with sambar or ragi dosa can support steady energy.');
    }
    if (suggestions.length === 0) {
      suggestions.push('Your recent logs already include a nice mix of meals! Keeping homemade portions steady with veggies, protein, and water is a great plan for tomorrow.');
    }
    return suggestions.join(' ');
  }

  if (q.includes('water') || q.includes('hydration')) {
    if (ctx.weeklyWaterTotalMl === 0) {
      return 'No water entries have been logged in the last 7 days yet. Tap a quick water preset anytime to start tracking.';
    }
    const avgMl = Math.round(ctx.weeklyWaterTotalMl / 7);
    return (
      `In the last 7 days, you logged ${ctx.weeklyWaterTotalMl} ml total across ${ctx.weeklyWaterDaysLogged} active days ` +
      `(averaging ${avgMl} ml/day). Today so far: ${ctx.todayWaterMl} ml out of your ${ctx.profile.hydrationTargetMl} ml target.`
    );
  }

  if (q.includes('task')) {
    const pending = ctx.tasks.filter((t) => !t.isCompleted);
    if (pending.length === 0) {
      return 'You have zero pending tasks right now!';
    }
    const topTitles = pending
      .slice(0, 5)
      .map((t) => `• ${t.title}${t.dueDate ? ` (${t.dueDate})` : ''}`)
      .join('\n');
    return `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'}:\n${topTitles}`;
  }

  if (q.includes('weight')) {
    if (ctx.weightLogs.length === 0) {
      return `No weight entries have been logged yet. Your profile starting weight is ${ctx.profile.startingWeightKg} kg and current weight is ${ctx.profile.currentWeightKg} kg.`;
    }
    const monthCutoff = addDays(ctx.todayKey, -30);
    const monthLogs = [...ctx.weightLogs]
      .filter((l) => l.dateKey >= monthCutoff)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    if (monthLogs.length < 2) {
      const latest = ctx.weightLogs[0];
      return `You have 1 logged entry (${latest.weightKg} kg on ${latest.dateKey}). Log another entry later to view a monthly trend.`;
    }
    const first = monthLogs[0];
    const last = monthLogs[monthLogs.length - 1];
    const diff = Math.round((last.weightKg - first.weightKg) * 10) / 10;
    return (
      `Over ${monthLogs.length} entries in the past 30 days, your weight moved from ${first.weightKg} kg (${first.dateKey}) ` +
      `to ${last.weightKg} kg (${last.dateKey}) — a ${diff > 0 ? '+' : ''}${diff} kg trend.`
    );
  }

  if (q.includes('medicine')) {
    if (ctx.medicineHistorySummary.length === 0) {
      return 'No medicine action history has been recorded yet. Configure your schedule in Medicine Reminders whenever ready.';
    }
    return `Recent medicine log entries:\n${ctx.medicineHistorySummary.slice(0, 6).join('\n')}`;
  }

  // Default: "How was my day?"
  const macros = sumMealMacros(ctx.todayMeals);
  const medsTaken = ctx.medicinesToday.filter((m) => m.effectiveStatus === 'taken').length;
  const habitsDone = ctx.habitsToday.filter((h) => h.completedToday).length;
  const tasksDoneToday = ctx.tasks.filter(
    (t) => t.isCompleted && t.completedAt?.startsWith(ctx.todayKey)
  ).length;
  const movementDone = ctx.todayMovement.filter((m) => m.status === 'done').length;

  return (
    `Here is your grounded summary for ${formatDisplayDate(ctx.todayKey)}:\n` +
    `• Water: ${ctx.todayWaterMl} / ${ctx.profile.hydrationTargetMl} ml\n` +
    `• Meals: ${ctx.todayMeals.length} logged (~${macros.caloriesEst} kcal est.)\n` +
    `• Medicines: ${medsTaken} / ${ctx.medicinesToday.length} marked taken\n` +
    `• Habits: ${habitsDone} / ${ctx.habitsToday.length} checked off\n` +
    `• Movement breaks: ${movementDone}\n` +
    `• Tasks completed today: ${tasksDoneToday}`
  );
}
