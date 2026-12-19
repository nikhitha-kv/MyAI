/// <reference types="jest" />
import { WATER_PRESETS_ML } from '@/constants/defaults';
import { STARTER_INDIAN_FOODS } from '@/constants/starterFoods';
import { computeIntervalSlotsForDay } from '@/notifications/notificationEngine';
import {
  generateHomeCompanionGreeting,
  parseOfflineCompanionMessage,
} from '@/services/ai/companionEngine';
import { PersonalContext } from '@/services/ai/prompts';
import { resolveThemeId } from '@/theme/ThemeProvider';
import { normalizeThemeId } from '@/theme/tokens';
import { estimateNutritionFromFoodName } from '@/utils/foodEstimator';

const baseContext: PersonalContext = {
  userName: 'Nikhitha',
  language: 'en',
  todayWaterMl: 500,
  hydrationTargetMl: 2500,
  todayMealsCount: 1,
  todayMealsSummary: ['Idli'],
  todayCaloriesEst: 116,
  pendingMedicinesCount: 1,
  pendingMedicineNames: ['Vitamin D'],
  lastSleepHours: 7.2,
  movementBreaksToday: 1,
  pendingTasksCount: 2,
  currentWeight: 100,
  recentFoods: ['Idli'],
  memories: [],
};

describe('MyAI 2.0 Core Features', () => {
  test('theme normalization maps legacy themes cleanly to Pastel Dream and supports all 4 themes', () => {
    expect(normalizeThemeId('mixed_pastel')).toBe('pastel_dream');
    expect(normalizeThemeId('lavender_peach')).toBe('pastel_dream');
    expect(normalizeThemeId('pastel_green')).toBe('pastel_dream');
    expect(resolveThemeId('system', 'dark')).toBe('galaxy');
    expect(resolveThemeId('system', 'light')).toBe('pastel_dream');
    expect(resolveThemeId('dark_aqua', 'light')).toBe('dark_aqua');
    expect(resolveThemeId('butterfly_garden', 'dark')).toBe('butterfly_garden');
  });

  test('hydration presets include tiny sips down to 15 ml', () => {
    expect(WATER_PRESETS_ML).toEqual([15, 30, 50, 100, 250]);
  });

  test('starter Indian food catalog includes key South & North Indian staples', () => {
    const names = STARTER_INDIAN_FOODS.map((f) => f.name.toLowerCase());
    expect(names).toContain('idli');
    expect(names).toContain('masala dosa');
    expect(names).toContain('chicken biryani');
    expect(names).toContain('curd rice');
    expect(names).toContain('buttermilk');
  });

  test('food estimator calculates reasonable nutrition estimates for Indian foods', () => {
    const est = estimateNutritionFromFoodName('2 Idli and Sambar');
    expect(est.caloriesEst).toBeGreaterThan(100);
    expect(est.proteinGEst).toBeGreaterThan(3);
  });

  test('offline AI companion parses natural language food, water, sleep, and period logs', () => {
    const foodTurn = parseOfflineCompanionMessage('I had two idlis and sambar for breakfast', baseContext);
    expect(foodTurn.intent).toBe('log_food');
    expect(foodTurn.proposedAction?.needsConfirmation).toBe(true);
    expect(foodTurn.proposedAction?.data.mealType).toBe('breakfast');

    const waterTurn = parseOfflineCompanionMessage('I drank just a little water', baseContext);
    expect(waterTurn.intent).toBe('log_water');
    expect(Number(waterTurn.proposedAction?.data.amountMl)).toBe(30);

    const sleepTurn = parseOfflineCompanionMessage('I slept at 12 and woke up at 7', baseContext);
    expect(sleepTurn.intent).toBe('log_sleep');
    expect(sleepTurn.proposedAction?.data.bedtime).toBe('00:00');
    expect(sleepTurn.proposedAction?.data.wakeTime).toBe('07:00');

    const periodTurn = parseOfflineCompanionMessage('I started my period today', baseContext);
    expect(periodTurn.intent).toBe('log_period');
    expect(periodTurn.proposedAction?.data.action).toBe('start');
  });

  test('offline AI companion answers grounded insights without fabricating', () => {
    const res = parseOfflineCompanionMessage('How much water did I drink today?', baseContext);
    expect(res.intent).toBe('ask_insight');
    expect(res.replyText).toContain('500 ml');
  });

  test('home greeting adapts to pending medicines and returns quick replies', () => {
    const greeting = generateHomeCompanionGreeting(baseContext);
    expect(greeting.quickReplies.length).toBeGreaterThan(0);
    expect(greeting.message.length).toBeGreaterThan(10);
  });

  test('movement reminder slots stay strictly inside work hours and respect quiet hours', () => {
    const slots = computeIntervalSlotsForDay({
      startTime: '09:30',
      endTime: '18:30',
      intervalMinutes: 90,
      quietStart: '22:00',
      quietEnd: '07:30',
      maxSlots: 4,
    });
    expect(slots.length).toBe(4);
    for (const slot of slots) {
      const mins = slot.hour * 60 + slot.minute;
      expect(mins).toBeGreaterThanOrEqual(9 * 60 + 30);
      expect(mins).toBeLessThanOrEqual(18 * 60 + 30);
    }
  });
});
