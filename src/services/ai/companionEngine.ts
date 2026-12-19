import { ProposedAIAction } from '@/services/ai/aiTools';
import {
  DEFAULT_OPENROUTER_MODEL,
  OPENROUTER_API_BASE,
  getAIProxyUrl,
  getOpenRouterKey,
} from '@/services/ai/modelConfig';
import { PersonalContext, buildSystemPrompt } from '@/services/ai/prompts';
import { toDateKey } from '@/utils/date';

export interface CompanionTurnResult {
  replyText: string;
  intent: ProposedAIAction['intent'];
  isOffline: boolean;
  proposedAction: ProposedAIAction | null;
  error?: string;
}

export interface HomeGreetingData {
  message: string;
  quickReplies: string[];
  mood: 'idle' | 'happy' | 'encouraging' | 'reminding' | 'sleeping';
}

function parse24HourTimeFromText(text: string, midnightIfBare12 = false): string | null {
  const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const min = Number(match[2] ?? 0);
  const ampm = match[3]?.toLowerCase();
  if (ampm === 'pm' && hour < 12) hour += 12;
  if (ampm === 'am' && hour === 12) hour = 0;
  if (!ampm && hour === 12 && midnightIfBare12) hour = 0;
  if (hour > 23 || min > 59) return null;
  return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function parseOfflineCompanionMessage(
  rawInput: string,
  ctx: PersonalContext
): CompanionTurnResult {
  const lower = rawInput.toLowerCase().trim();

  // 0. Grounded Insights Q&A (check questions before logging triggers)
  if (/^(how|what|show)\b/.test(lower) || /\b(how much|how was|what tasks|show my|summary)\b/.test(lower)) {
    if (lower.includes('water') || lower.includes('hydration')) {
      const pct = Math.round((ctx.todayWaterMl / Math.max(1, ctx.hydrationTargetMl)) * 100);
      return {
        intent: 'ask_insight',
        isOffline: true,
        replyText: `Today you have logged ${ctx.todayWaterMl} ml of water (${pct}% of your ${ctx.hydrationTargetMl} ml target).`,
        proposedAction: null,
      };
    }
    if (lower.includes('food') || lower.includes('meal') || lower.includes('eat')) {
      return {
        intent: 'ask_insight',
        isOffline: true,
        replyText:
          ctx.todayMealsCount > 0
            ? `Today you logged ${ctx.todayMealsCount} meal item(s): ${ctx.todayMealsSummary.join(', ')} (~${Math.round(ctx.todayCaloriesEst)} kcal estimated).`
            : "You haven't logged any meals today yet. Tell me what you had whenever you're ready!",
        proposedAction: null,
      };
    }
    return {
      intent: 'ask_insight',
      isOffline: true,
      replyText: `Today so far: ${ctx.todayWaterMl} ml water, ${ctx.todayMealsCount} meal item(s), ${ctx.pendingMedicinesCount} pending medicine(s), and ${ctx.pendingTasksCount} pending task(s).`,
      proposedAction: null,
    };
  }

  // 1. Water logging
  if (/\b(water|sip|sips|glass|ml|thanni|drank|hydrated?)\b/.test(lower)) {
    const mlMatch = lower.match(/(\d+)\s*ml/);
    let amountMl = mlMatch ? Number(mlMatch[1]) : 0;
    if (!amountMl) {
      if (/\b(little|small|tiny|one sip|konjam)\b/.test(lower)) amountMl = 30;
      else if (/\b(few sips)\b/.test(lower)) amountMl = 50;
      else if (/\b(half glass)\b/.test(lower)) amountMl = 100;
      else if (/\b(two glass|2 glass|bottle)\b/.test(lower)) amountMl = 500;
      else amountMl = 250;
    }
    const isAmbiguous = !mlMatch && /\b(little|some|water)\b/.test(lower);
    return {
      intent: 'log_water',
      isOffline: true,
      replyText: isAmbiguous
        ? `Got it! Would you like me to log ${amountMl} ml of water for you?`
        : `Nice! I've logged ${amountMl} ml of water for you.`,
      proposedAction: {
        intent: 'log_water',
        confidence: isAmbiguous ? 'medium' : 'high',
        needsConfirmation: isAmbiguous,
        summaryLabel: `Log ${amountMl} ml water`,
        data: { amountMl },
      },
    };
  }

  // 2. Sleep logging
  if (/\b(slept|sleep|woke|wake up)\b/.test(lower) && /\d/.test(lower)) {
    const times = [...lower.matchAll(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/gi)]
      .map((m, idx) => parse24HourTimeFromText(m[0], idx === 0))
      .filter((t): t is string => Boolean(t));
    const bedtime = times[0] ?? '23:00';
    const wakeTime = times[1] ?? '07:00';
    return {
      intent: 'log_sleep',
      isOffline: true,
      replyText: `I captured your sleep from ${bedtime} to ${wakeTime}. Tap Confirm to save it to your sleep log.`,
      proposedAction: {
        intent: 'log_sleep',
        confidence: 'medium',
        needsConfirmation: true,
        summaryLabel: `Log sleep (${bedtime} → ${wakeTime})`,
        data: { bedtime, wakeTime, qualityRating: 4 },
      },
    };
  }

  // 3. Menstrual period
  if (/\b(period|periods|cycle)\b/.test(lower)) {
    const isEnd = /\b(end|ended|stopped|over)\b/.test(lower);
    const todayKey = toDateKey();
    return {
      intent: 'log_period',
      isOffline: true,
      replyText: isEnd
        ? `Got it. Would you like me to mark your period as ended today (${todayKey})?`
        : `Thanks for sharing. Would you like me to mark your period as started today (${todayKey})?`,
      proposedAction: {
        intent: 'log_period',
        confidence: 'high',
        needsConfirmation: true,
        summaryLabel: isEnd ? `End period (${todayKey})` : `Start period (${todayKey})`,
        data: { action: isEnd ? 'end' : 'start', dateKey: todayKey },
      },
    };
  }

  // 4. Medicine
  if (/\b(medicine|meds|tablet|pill|dose|vitamin)\b/.test(lower)) {
    if (/\b(remind|reminder|after dinner|after lunch|before food)\b/.test(lower)) {
      const time = parse24HourTimeFromText(lower) ?? (lower.includes('dinner') ? '21:15' : '09:00');
      return {
        intent: 'set_reminder',
        isOffline: true,
        replyText: `I can add a reminder to take your medicine at ${time}. Confirm to save it to your tasks?`,
        proposedAction: {
          intent: 'set_reminder',
          confidence: 'medium',
          needsConfirmation: true,
          summaryLabel: `Add medicine reminder at ${time}`,
          data: { title: 'Take medicine', time, category: 'health', dueDate: toDateKey() },
        },
      };
    }

    const forgot = /\b(forgot|missed|skip|skipped)\b/.test(lower);
    const taken = /\b(took|taken|done|had)\b/.test(lower);
    if (forgot) {
      return {
        intent: 'log_medicine',
        isOffline: true,
        replyText:
          ctx.pendingMedicinesCount > 0
            ? `That happens — no guilt at all. Never double a dose; follow your provider's guidance. Should I mark "${ctx.pendingMedicineNames[0]}" as skipped or snooze it?`
            : 'That happens — no guilt at all. Never double a missed dose; follow your healthcare provider’s instructions.',
        proposedAction:
          ctx.pendingMedicinesCount > 0
            ? {
                intent: 'log_medicine',
                confidence: 'medium',
                needsConfirmation: true,
                summaryLabel: `Snooze ${ctx.pendingMedicineNames[0]}`,
                data: { action: 'snoozed', medicineName: ctx.pendingMedicineNames[0] },
              }
            : null,
      };
    }
    if (taken && ctx.pendingMedicinesCount > 0) {
      return {
        intent: 'log_medicine',
        isOffline: true,
        replyText: `Great! Should I mark "${ctx.pendingMedicineNames[0]}" as Taken?`,
        proposedAction: {
          intent: 'log_medicine',
          confidence: 'high',
          needsConfirmation: true,
          summaryLabel: `Mark ${ctx.pendingMedicineNames[0]} Taken`,
          data: { action: 'taken', medicineName: ctx.pendingMedicineNames[0] },
        },
      };
    }
  }

  // 5. Weight
  const weightMatch = lower.match(/\b(?:weight|weigh|am)\s*(?:is|at)?\s*(\d{2,3}(?:\.\d+)?)\s*kg\b/);
  if (weightMatch) {
    const weightKg = Number(weightMatch[1]);
    return {
      intent: 'log_weight',
      isOffline: true,
      replyText: `Got it — ${weightKg.toFixed(1)} kg. Confirm to save this to your Weight Journey?`,
      proposedAction: {
        intent: 'log_weight',
        confidence: 'high',
        needsConfirmation: true,
        summaryLabel: `Log weight: ${weightKg.toFixed(1)} kg`,
        data: { weightKg },
      },
    };
  }

  // 6. Food logging ("I had two idlis and sambar for breakfast")
  const mealMatch = lower.match(/\b(breakfast|lunch|evening|snack|dinner)\b/);
  const foodTrigger = /\b(had|ate|eating|eat|saapten)\b/.test(lower) || Boolean(mealMatch);
  if (foodTrigger && !/\bhow was\b|\bwhat\b|\bsummary\b/.test(lower)) {
    const mealType =
      mealMatch?.[1] === 'snack'
        ? 'evening'
        : ((mealMatch?.[1] as 'breakfast' | 'lunch' | 'evening' | 'dinner' | undefined) ??
          (new Date().getHours() < 11
            ? 'breakfast'
            : new Date().getHours() < 15
              ? 'lunch'
              : new Date().getHours() < 19
                ? 'evening'
                : 'dinner'));

    const numberWords: Record<string, number> = {
      one: 1,
      a: 1,
      an: 1,
      two: 2,
      three: 3,
      four: 4,
      half: 0.5,
    };
    const commonFoods = [
      'idli',
      'mini idli',
      'masala dosa',
      'podi dosa',
      'ghee dosa',
      'rava dosa',
      'plain dosa',
      'dosa',
      'chapathi',
      'parotta',
      'poori',
      'pongal',
      'upma',
      'appam',
      'idiyappam',
      'puttu',
      'sambar',
      'rasam',
      'curd rice',
      'lemon rice',
      'tomato rice',
      'coconut rice',
      'chicken biryani',
      'egg biryani',
      'biryani',
      'rice',
      'oats',
      'bread',
      'tea',
      'coffee',
      'milk',
      'buttermilk',
      'sundal',
      'vadai',
      'samosa',
      'egg',
      'chicken',
      'fish curry',
      'dal',
    ];

    const detected: { name: string; quantity: number; portionLabel: string }[] = [];
    for (const food of commonFoods) {
      if (lower.includes(food)) {
        // Avoid matching 'dosa' if 'masala dosa' already matched
        if (food === 'dosa' && detected.some((d) => d.name.includes('dosa'))) continue;
        if (food === 'rice' && detected.some((d) => d.name.includes('rice'))) continue;
        if (food === 'biryani' && detected.some((d) => d.name.includes('biryani'))) continue;
        if (food === 'idli' && detected.some((d) => d.name.includes('idli'))) continue;

        const qtyRegex = new RegExp(`(\\d+|one|two|three|four|half)\\s+${food}s?`, 'i');
        const qm = lower.match(qtyRegex);
        const qtyRaw = qm?.[1]?.toLowerCase();
        const quantity = qtyRaw
          ? Number(qtyRaw) || numberWords[qtyRaw] || 1
          : 1;
        detected.push({
          name: food.replace(/\b\w/g, (c) => c.toUpperCase()),
          quantity,
          portionLabel: `${quantity} serving`,
        });
      }
    }

    if (detected.length > 0) {
      const label = detected.map((d) => `${d.quantity} × ${d.name}`).join(' + ');
      return {
        intent: 'log_food',
        isOffline: true,
        replyText: `Sounds good! Ready to log ${label} for ${mealType}?`,
        proposedAction: {
          intent: 'log_food',
          confidence: 'high',
          needsConfirmation: true,
          summaryLabel: `Log ${label} (${mealType})`,
          data: { mealType, items: detected },
        },
      };
    }
  }

  // 7. Grounded Insights Q&A
  if (/\b(how|what|show|water|food|sleep|medicine|task|summary|day)\b/.test(lower)) {
    if (lower.includes('water') || lower.includes('hydration')) {
      const pct = Math.round((ctx.todayWaterMl / Math.max(1, ctx.hydrationTargetMl)) * 100);
      return {
        intent: 'ask_insight',
        isOffline: true,
        replyText: `Today you have logged ${ctx.todayWaterMl} ml of water (${pct}% of your ${ctx.hydrationTargetMl} ml target).`,
        proposedAction: null,
      };
    }
    if (lower.includes('food') || lower.includes('meal') || lower.includes('eat')) {
      return {
        intent: 'ask_insight',
        isOffline: true,
        replyText:
          ctx.todayMealsCount > 0
            ? `Today you logged ${ctx.todayMealsCount} meal item(s): ${ctx.todayMealsSummary.join(', ')} (~${Math.round(ctx.todayCaloriesEst)} kcal estimated).`
            : "You haven't logged any meals today yet. Tell me what you had whenever you're ready!",
        proposedAction: null,
      };
    }
    return {
      intent: 'ask_insight',
      isOffline: true,
      replyText: `Today so far: ${ctx.todayWaterMl} ml water, ${ctx.todayMealsCount} meal item(s), ${ctx.pendingMedicinesCount} pending medicine(s), and ${ctx.pendingTasksCount} pending task(s).`,
      proposedAction: null,
    };
  }

  // 8. Gentle fallback chat
  return {
    intent: 'general_chat',
    isOffline: true,
    replyText: `I'm here with you, ${ctx.userName}. You can tell me things like "I had two idlis and sambar for breakfast", "I drank a little water", or "How was my food today?".`,
    proposedAction: null,
  };
}

export function generateHomeCompanionGreeting(ctx: PersonalContext): HomeGreetingData {
  const hour = new Date().getHours();
  const isMorning = hour >= 5 && hour < 12;
  const isAfternoon = hour >= 12 && hour < 17;
  const isEvening = hour >= 17 && hour < 21;

  if (isMorning && ctx.todayMealsCount === 0) {
    const sleepNote =
      ctx.lastSleepHours !== null && ctx.lastSleepHours < 6.5
        ? `You had ${ctx.lastSleepHours.toFixed(1)}h of sleep last night — let's keep today gentle. `
        : '';
    return {
      message: `${sleepNote}Have you had your breakfast yet?`,
      quickReplies: ['Yes, I had breakfast', 'Not yet', "I'll have it soon"],
      mood: 'encouraging',
    };
  }

  if (ctx.pendingMedicinesCount > 0) {
    return {
      message: `You have ${ctx.pendingMedicinesCount} scheduled medicine reminder${ctx.pendingMedicinesCount > 1 ? 's' : ''} (${ctx.pendingMedicineNames[0]}). Have you taken it?`,
      quickReplies: ['Yes, taken', 'Snooze 15 min', 'Open medicines'],
      mood: 'reminding',
    };
  }

  if (isAfternoon && ctx.todayMealsCount === 0) {
    return {
      message: "Looks like you haven't logged your lunch yet. What did you have?",
      quickReplies: ['Log my lunch', 'Just had a light snack', 'Skip for now'],
      mood: 'idle',
    };
  }

  if (ctx.movementBreaksToday === 0 && hour >= 11 && hour <= 18) {
    return {
      message: "Hey! It's been a bit since you moved. Want to take a short 2-minute stretch or walk?",
      quickReplies: ['Done, I moved!', 'Remind me later', 'Open movement'],
      mood: 'encouraging',
    };
  }

  if (isEvening && ctx.todayWaterMl < ctx.hydrationTargetMl * 0.7) {
    return {
      message: `You're at ${ctx.todayWaterMl} ml of water today. Care for a calm sip or evening tea?`,
      quickReplies: ['Log 100 ml water', 'Log evening tea', "I'm good for now"],
      mood: 'happy',
    };
  }

  if (hour >= 21 || hour < 5) {
    return {
      message: `You logged ${ctx.todayWaterMl} ml water and ${ctx.todayMealsCount} meal item(s) today. Wishing you a peaceful rest tonight.`,
      quickReplies: ['Log my sleep', 'Review my day'],
      mood: 'sleeping',
    };
  }

  return {
    message: `You're doing steadily today — ${ctx.todayWaterMl} ml water and ${ctx.todayMealsCount} meal item(s) logged. Anything I can help you with?`,
    quickReplies: ['Log water', 'Log a meal', 'Ask about my day'],
    mood: 'happy',
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function sendCompanionMessage(params: {
  userMessage: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  context: PersonalContext;
  aiCloudEnabled: boolean;
  model?: string;
}): Promise<CompanionTurnResult> {
  const { userMessage, history, context, aiCloudEnabled, model } = params;

  if (!aiCloudEnabled) {
    return parseOfflineCompanionMessage(userMessage, context);
  }

  const proxyUrl = await getAIProxyUrl();
  const apiKey = await getOpenRouterKey();

  if (!proxyUrl && !apiKey) {
    return parseOfflineCompanionMessage(userMessage, context);
  }

  const endpoint = proxyUrl ? proxyUrl : `${OPENROUTER_API_BASE}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'HTTP-Referer': 'https://github.com/nikhitha-kv/MyAI',
    'X-Title': 'MyAI Companion',
  };
  if (apiKey && !proxyUrl) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const messages = [
    { role: 'system', content: buildSystemPrompt(context) },
    ...history.slice(-10),
    { role: 'user', content: userMessage },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: model || DEFAULT_OPENROUTER_MODEL,
        messages,
        temperature: 0.4,
        max_tokens: 400,
      }),
    });

    if (!res.ok) {
      const fallback = parseOfflineCompanionMessage(userMessage, context);
      return {
        ...fallback,
        error: `Cloud AI returned ${res.status}; used offline companion.`,
      };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const rawContent = json.choices?.[0]?.message?.content ?? '';
    const parsed = extractJsonObject(rawContent);

    if (!parsed) {
      return {
        intent: 'general_chat',
        isOffline: false,
        replyText: rawContent.trim() || parseOfflineCompanionMessage(userMessage, context).replyText,
        proposedAction: null,
      };
    }

    const intent = (parsed.intent as ProposedAIAction['intent']) ?? 'general_chat';
    const replyText =
      typeof parsed.replyText === 'string' && parsed.replyText.trim()
        ? parsed.replyText.trim()
        : 'Got it!';
    const data = (parsed.data as Record<string, unknown>) ?? {};
    const confidence =
      (parsed.confidence as ProposedAIAction['confidence']) ?? 'medium';
    const needsConfirmation =
      typeof parsed.needsConfirmation === 'boolean'
        ? parsed.needsConfirmation
        : intent !== 'log_water';

    const actionableIntents = [
      'log_food',
      'log_water',
      'log_medicine',
      'log_sleep',
      'log_weight',
      'log_period',
      'add_task',
      'set_reminder',
    ];

    const proposedAction: ProposedAIAction | null = actionableIntents.includes(intent)
      ? {
          intent,
          confidence,
          needsConfirmation,
          summaryLabel: replyText.slice(0, 64),
          data,
        }
      : null;

    return {
      intent,
      isOffline: false,
      replyText,
      proposedAction,
    };
  } catch (err) {
    const fallback = parseOfflineCompanionMessage(userMessage, context);
    return {
      ...fallback,
      error: err instanceof Error ? err.message : 'Network unavailable; used offline companion.',
    };
  } finally {
    clearTimeout(timer);
  }
}
