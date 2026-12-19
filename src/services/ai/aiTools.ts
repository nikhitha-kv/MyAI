import { useMyAIStore } from '@/store/useMyAIStore';
import { MealType, TaskCategory } from '@/types';
import { toDateKey } from '@/utils/date';
import { estimateNutritionFromFoodName } from '@/utils/foodEstimator';

export interface ProposedAIAction {
  intent:
    | 'log_food'
    | 'log_water'
    | 'log_medicine'
    | 'log_sleep'
    | 'log_weight'
    | 'log_period'
    | 'add_task'
    | 'set_reminder'
    | 'ask_insight'
    | 'general_chat';
  confidence: 'high' | 'medium' | 'low';
  needsConfirmation: boolean;
  summaryLabel: string;
  data: Record<string, unknown>;
}

function inferMealTypeFromHour(hour: number): MealType {
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 19) return 'evening';
  return 'dinner';
}

function computeBedAndWakeIso(bedtimeHHmm: string, wakeHHmm: string): {
  bedtimeIso: string;
  wakeTimeIso: string;
  durationMinutes: number;
} {
  const [bh = 23, bm = 0] = bedtimeHHmm.split(':').map(Number);
  const [wh = 7, wm = 0] = wakeHHmm.split(':').map(Number);
  const wakeDate = new Date();
  wakeDate.setHours(wh, wm, 0, 0);

  const bedDate = new Date(wakeDate);
  bedDate.setHours(bh, bm, 0, 0);
  if (bedDate >= wakeDate) {
    bedDate.setDate(bedDate.getDate() - 1);
  }
  const durationMinutes = Math.max(
    30,
    Math.round((wakeDate.getTime() - bedDate.getTime()) / 60_000)
  );
  return {
    bedtimeIso: bedDate.toISOString(),
    wakeTimeIso: wakeDate.toISOString(),
    durationMinutes,
  };
}

export async function executeValidatedAIAction(
  action: ProposedAIAction
): Promise<{ executed: boolean; resultSummary: string }> {
  const store = useMyAIStore.getState();
  const data = action.data ?? {};

  switch (action.intent) {
    case 'log_water': {
      const rawMl = Number(data.amountMl ?? 100);
      const amountMl = Number.isFinite(rawMl) ? Math.min(2000, Math.max(10, Math.round(rawMl))) : 100;
      await store.logWater(amountMl);
      return { executed: true, resultSummary: `Logged ${amountMl} ml of water.` };
    }

    case 'log_food': {
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const fallbackName = typeof data.foodName === 'string' ? data.foodName : '';
      const itemsToLog =
        rawItems.length > 0
          ? rawItems
          : fallbackName
            ? [{ name: fallbackName, quantity: Number(data.quantity ?? 1), portionLabel: String(data.portionLabel ?? '1 serving') }]
            : [];

      if (itemsToLog.length === 0) {
        return { executed: false, resultSummary: 'Could not identify the food item to log.' };
      }

      const mealTypeRaw = String(data.mealType ?? '').toLowerCase();
      const validMealTypes: MealType[] = ['breakfast', 'lunch', 'evening', 'dinner'];
      const mealType: MealType = validMealTypes.includes(mealTypeRaw as MealType)
        ? (mealTypeRaw as MealType)
        : inferMealTypeFromHour(new Date().getHours());

      const loggedNames: string[] = [];
      for (const item of itemsToLog) {
        const name = String((item as Record<string, unknown>).name ?? '').trim();
        if (!name) continue;
        const qtyRaw = Number((item as Record<string, unknown>).quantity ?? 1);
        const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.min(12, qtyRaw) : 1;
        const portionLabel = String((item as Record<string, unknown>).portionLabel ?? `${quantity} serving`);

        const matchedFood = store.foodItems.find(
          (f) =>
            f.name.toLowerCase() === name.toLowerCase() ||
            f.name.toLowerCase().includes(name.toLowerCase()) ||
            name.toLowerCase().includes(f.name.toLowerCase())
        );

        if (matchedFood) {
          await store.logFoodItem({
            mealType,
            food: matchedFood,
            portionLabel,
            quantity,
            isHomemade: matchedFood.isHomemade,
          });
          loggedNames.push(`${quantity} × ${matchedFood.name}`);
        } else {
          const est = estimateNutritionFromFoodName(name);
          await store.logCustomFood({
            mealType,
            foodName: name,
            portionLabel,
            quantity,
            caloriesEst: Math.round(est.caloriesEst * quantity),
            carbsGEst: Number((est.carbsGEst * quantity).toFixed(1)),
            proteinGEst: Number((est.proteinGEst * quantity).toFixed(1)),
            fatGEst: Number((est.fatGEst * quantity).toFixed(1)),
            fiberGEst: Number((est.fiberGEst * quantity).toFixed(1)),
            isHomemade: true,
          });
          loggedNames.push(`${quantity} × ${name}`);
        }
      }

      if (loggedNames.length === 0) {
        return { executed: false, resultSummary: 'No valid food items found to save.' };
      }
      return {
        executed: true,
        resultSummary: `Saved ${loggedNames.join(' + ')} to ${mealType} (estimated nutrition).`,
      };
    }

    case 'log_medicine': {
      const actionType = String(data.action ?? 'taken') as 'taken' | 'snoozed' | 'skipped';
      const medName = typeof data.medicineName === 'string' ? data.medicineName.toLowerCase() : '';
      const candidates = store.medicinesToday.filter((m) => m.effectiveStatus === 'pending' || m.effectiveStatus === 'snoozed');
      const target =
        (medName ? store.medicinesToday.find((m) => m.name.toLowerCase().includes(medName)) : null) ??
        candidates[0];

      if (!target) {
        return { executed: false, resultSummary: 'No scheduled medicine found for today.' };
      }
      await store.actOnMedicine(target.id, actionType);
      return {
        executed: true,
        resultSummary: `Marked ${target.name} as ${actionType}.`,
      };
    }

    case 'log_sleep': {
      const bedtime = typeof data.bedtime === 'string' ? data.bedtime : '23:00';
      const wakeTime = typeof data.wakeTime === 'string' ? data.wakeTime : '07:00';
      const quality = Math.min(5, Math.max(1, Number(data.qualityRating ?? 4)));
      const { bedtimeIso, wakeTimeIso, durationMinutes } = computeBedAndWakeIso(bedtime, wakeTime);
      await store.saveSleepEntry({
        bedtimeIso,
        wakeTimeIso,
        durationMinutes,
        qualityRating: quality,
        wakeCheckinStatus: 'awake',
        notes: 'Logged via MyAI Companion',
      });
      return {
        executed: true,
        resultSummary: `Logged ${(durationMinutes / 60).toFixed(1)} hours of sleep (${bedtime} to ${wakeTime}).`,
      };
    }

    case 'log_weight': {
      const weightKg = Number(data.weightKg);
      if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300) {
        return { executed: false, resultSummary: 'Please enter a valid weight in kg.' };
      }
      await store.logWeight({
        weightKg: Number(weightKg.toFixed(1)),
        notes: 'Logged via MyAI Companion',
      });
      return { executed: true, resultSummary: `Recorded weight: ${weightKg.toFixed(1)} kg.` };
    }

    case 'log_period': {
      const periodAction = String(data.action ?? 'start');
      const dateKey = typeof data.dateKey === 'string' ? data.dateKey : toDateKey();
      if (periodAction === 'end') {
        const active = store.menstrualCycles.find((c) => !c.endDate);
        if (!active) {
          return { executed: false, resultSummary: 'No active period cycle found to end.' };
        }
        await store.saveCycle({ id: active.id, startDate: active.startDate, endDate: dateKey });
        return { executed: true, resultSummary: `Marked period ended on ${dateKey}.` };
      }
      await store.saveCycle({ startDate: dateKey });
      return { executed: true, resultSummary: `Recorded period start on ${dateKey}.` };
    }

    case 'add_task':
    case 'set_reminder': {
      const title = String(data.title ?? '').trim();
      if (!title) {
        return { executed: false, resultSummary: 'Task title was empty.' };
      }
      const catRaw = String(data.category ?? 'health').toLowerCase();
      const validCats: TaskCategory[] = ['personal', 'work', 'health', 'home', 'other'];
      const category: TaskCategory = validCats.includes(catRaw as TaskCategory)
        ? (catRaw as TaskCategory)
        : 'health';
      const dueDate = typeof data.dueDate === 'string' ? data.dueDate : toDateKey();
      const dueTime = typeof data.dueTime === 'string' ? data.dueTime : typeof data.time === 'string' ? data.time : null;
      await store.addTaskItem({
        title,
        category,
        dueDate,
        dueTime,
        priority: 'medium',
      });
      return {
        executed: true,
        resultSummary: `Added reminder/task: "${title}"${dueTime ? ` at ${dueTime}` : ''}.`,
      };
    }

    default:
      return { executed: false, resultSummary: 'No database change needed.' };
  }
}
