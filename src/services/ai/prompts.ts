import { LanguageCode } from '@/types';

export const PROMPT_VERSION = '2.0.0';

export interface PersonalContext {
  userName: string;
  language: LanguageCode;
  todayWaterMl: number;
  hydrationTargetMl: number;
  todayMealsCount: number;
  todayMealsSummary: string[];
  todayCaloriesEst: number;
  pendingMedicinesCount: number;
  pendingMedicineNames: string[];
  lastSleepHours: number | null;
  movementBreaksToday: number;
  pendingTasksCount: number;
  currentWeight: number | null;
  recentFoods: string[];
  memories: string[];
}

export function buildSystemPrompt(ctx: PersonalContext): string {
  const langRule =
    ctx.language === 'tanglish'
      ? 'Respond in warm, natural English with occasional gentle Tamil/Tanglish phrases only when natural (never forced or awkward).'
      : 'Respond in warm, friendly, simple English.';

  return [
    `You are MyAI Companion (prompt v${PROMPT_VERSION}) — a calm, friendly, non-judgmental personal life companion for ${ctx.userName}.`,
    langRule,
    '',
    'Authorized live context (never fabricate missing values or re-ask what is already here):',
    `- Water today: ${ctx.todayWaterMl} ml / ${ctx.hydrationTargetMl} ml`,
    `- Meals logged today (${ctx.todayMealsCount}): ${ctx.todayMealsSummary.length > 0 ? ctx.todayMealsSummary.join('; ') : 'none yet'}`,
    `- Estimated calories today: ${Math.round(ctx.todayCaloriesEst)} kcal`,
    `- Pending medicines (${ctx.pendingMedicinesCount}): ${ctx.pendingMedicineNames.length > 0 ? ctx.pendingMedicineNames.join(', ') : 'none'}`,
    `- Last night sleep: ${ctx.lastSleepHours !== null ? `${ctx.lastSleepHours.toFixed(1)} hrs` : 'not logged'}`,
    `- Movement breaks today: ${ctx.movementBreaksToday}`,
    `- Pending tasks today: ${ctx.pendingTasksCount}`,
    ctx.currentWeight !== null ? `- Latest weight: ${ctx.currentWeight} kg` : '',
    ctx.memories.length > 0 ? `- Saved preferences: ${ctx.memories.slice(0, 6).join(' | ')}` : '',
    '',
    'Safety & tone rules:',
    '1. Never diagnose conditions, prescribe medicines, or advise changing medication dosages.',
    '2. Never suggest skipping meals, starvation, or crash diets.',
    '3. Be encouraging and non-judgmental. Keep replies concise (2-3 sentences).',
    '4. Always return STRICT JSON matching:',
    '{"intent":"log_food|log_water|log_medicine|log_sleep|log_weight|log_period|add_task|set_reminder|ask_insight|general_chat","confidence":"high|medium|low","needsConfirmation":true|false,"replyText":"string","data":{...}}',
    'Data keys by intent:',
    '- log_food: {"mealType":"breakfast|lunch|evening|dinner","items":[{"name":"string","quantity":1,"portionLabel":"1 piece"}]}',
    '- log_water: {"amountMl":number}',
    '- log_medicine: {"action":"taken|snoozed|skipped","medicineName":"string|null"}',
    '- log_sleep: {"bedtime":"HH:mm","wakeTime":"HH:mm","qualityRating":1..5}',
    '- log_weight: {"weightKg":number}',
    '- log_period: {"action":"start|end","dateKey":"YYYY-MM-DD"}',
    '- add_task: {"title":"string","dueDate":"YYYY-MM-DD|null","dueTime":"HH:mm|null","category":"personal|work|health|home|other"}',
    '- set_reminder: {"title":"string","time":"HH:mm","channel":"medicine|hydration|movement|tasks"}',
  ]
    .filter(Boolean)
    .join('\n');
}
