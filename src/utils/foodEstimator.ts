export interface EstimatedNutrition {
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
  matchedKeywords: string[];
}

interface DishProfile {
  keywords: string[];
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
}

/**
 * Transparent household nutrition lookup table for Indian & everyday foods.
 * Values represent ~1 standard household serving/cup/piece and are clearly
 * communicated as estimates, never clinical measurements.
 */
const INGREDIENT_AND_DISH_PROFILES: DishProfile[] = [
  // Staples & Grains
  { keywords: ['idli'], calories: 58, carbs: 12, protein: 2, fat: 0.4, fiber: 0.7 },
  { keywords: ['dosa', 'dosai'], calories: 135, carbs: 22, protein: 3.5, fat: 3.5, fiber: 1.0 },
  { keywords: ['uttapam', 'oothappam'], calories: 165, carbs: 26, protein: 4.5, fat: 4.5, fiber: 1.8 },
  { keywords: ['appam'], calories: 110, carbs: 22, protein: 2, fat: 1.5, fiber: 0.8 },
  { keywords: ['idiyappam', 'string hopper'], calories: 120, carbs: 25, protein: 2.5, fat: 0.8, fiber: 1.0 },
  { keywords: ['puttu'], calories: 195, carbs: 39, protein: 3.5, fat: 2.2, fiber: 2.0 },
  { keywords: ['chapathi', 'chapati', 'roti', 'phulka'], calories: 95, carbs: 18, protein: 3, fat: 1.5, fiber: 2.2 },
  { keywords: ['paratha', 'parotta', 'porotta'], calories: 220, carbs: 28, protein: 4.5, fat: 9.5, fiber: 2.0 },
  { keywords: ['poori', 'puri'], calories: 120, carbs: 14, protein: 2.2, fat: 6, fiber: 1.0 },
  { keywords: ['naan', 'kulcha'], calories: 245, carbs: 40, protein: 6.5, fat: 6.5, fiber: 1.8 },
  { keywords: ['bread', 'toast', 'sandwich'], calories: 160, carbs: 26, protein: 5, fat: 4, fiber: 2.0 },
  { keywords: ['rice', 'saadham', 'chawal', 'pulao'], calories: 205, carbs: 44, protein: 4.2, fat: 0.5, fiber: 0.7 },
  { keywords: ['biryani', 'briyani'], calories: 420, carbs: 52, protein: 17, fat: 15, fiber: 2.4 },
  { keywords: ['pongal'], calories: 240, carbs: 34, protein: 6.5, fat: 8.5, fiber: 2.0 },
  { keywords: ['upma', 'uppuma', 'khichdi'], calories: 195, carbs: 30, protein: 4.8, fat: 6, fiber: 2.4 },
  { keywords: ['poha', 'aval'], calories: 180, carbs: 32, protein: 3.5, fat: 4, fiber: 2.0 },
  { keywords: ['oats', 'oatmeal'], calories: 155, carbs: 27, protein: 5.5, fat: 2.8, fiber: 4.0 },
  { keywords: ['ragi', 'millet', 'kambu', 'thinai', 'varagu'], calories: 150, carbs: 28, protein: 4.2, fat: 2.0, fiber: 3.5 },
  { keywords: ['noodles', 'maggi', 'pasta'], calories: 290, carbs: 44, protein: 6.5, fat: 9.5, fiber: 2.2 },

  // Proteins (Veg & Non-Veg)
  { keywords: ['egg', 'omelette', 'omlet', 'muttai', 'bhurji'], calories: 85, carbs: 1, protein: 6.5, fat: 6, fiber: 0 },
  { keywords: ['chicken'], calories: 215, carbs: 4, protein: 24, fat: 11, fiber: 0.5 },
  { keywords: ['fish', 'meen', 'prawn', 'seafood'], calories: 175, carbs: 3, protein: 21, fat: 8.5, fiber: 0.4 },
  { keywords: ['mutton', 'lamb'], calories: 260, carbs: 4, protein: 22, fat: 17, fiber: 0.4 },
  { keywords: ['paneer'], calories: 235, carbs: 7, protein: 13, fat: 17, fiber: 0.8 },
  { keywords: ['tofu', 'soya'], calories: 145, carbs: 6, protein: 15, fat: 6.5, fiber: 2.0 },
  { keywords: ['dal', 'sambar', 'paruppu', 'kootu', 'chana', 'rajma', 'sundal', 'sprouts'], calories: 130, carbs: 19, protein: 6.8, fat: 2.8, fiber: 4.5 },
  { keywords: ['rasam'], calories: 45, carbs: 7, protein: 1.5, fat: 1.2, fiber: 1.0 },
  { keywords: ['curd', 'yogurt', 'thayir', 'raita'], calories: 100, carbs: 7, protein: 5.5, fat: 5.2, fiber: 0 },
  { keywords: ['milk', 'paal'], calories: 120, carbs: 10, protein: 6, fat: 6, fiber: 0 },

  // Vegetables & Salads
  { keywords: ['salad', 'cucumber', 'carrot', 'greens', 'keerai', 'spinach'], calories: 65, carbs: 11, protein: 2.5, fat: 1.2, fiber: 3.6 },
  { keywords: ['poriyal', 'veg', 'vegetable', 'sabzi', 'potato', 'aloo', 'gobi', 'bhindi', 'brinjal'], calories: 125, carbs: 15, protein: 3.2, fat: 5.5, fiber: 3.5 },
  { keywords: ['kurma', 'korma', 'gravy', 'masala', 'curry'], calories: 175, carbs: 14, protein: 5, fat: 11, fiber: 2.5 },

  // Fruits & Nuts
  { keywords: ['apple', 'banana', 'mango', 'papaya', 'orange', 'guava', 'watermelon', 'fruit', 'pazham', 'berry'], calories: 90, carbs: 22, protein: 1.1, fat: 0.3, fiber: 3.0 },
  { keywords: ['almond', 'badam', 'cashew', 'walnut', 'peanut', 'nut', 'seeds'], calories: 145, carbs: 5, protein: 4.5, fat: 12.5, fiber: 2.2 },

  // Beverages & Snacks
  { keywords: ['coffee', 'kaapi', 'tea', 'chai'], calories: 75, carbs: 9, protein: 2.5, fat: 3, fiber: 0 },
  { keywords: ['juice', 'smoothie', 'shake', 'lassi', 'buttermilk', 'moru'], calories: 135, carbs: 23, protein: 3.5, fat: 3, fiber: 1.0 },
  { keywords: ['vada', 'vadai', 'bajji', 'bonda', 'samosa', 'pakora', 'pakoda', 'fries'], calories: 175, carbs: 18, protein: 3.5, fat: 10, fiber: 1.6 },
  { keywords: ['biscuit', 'cookie', 'cake', 'pastry', 'brownie', 'sweet', 'halwa', 'laddu', 'payasam', 'gulab'], calories: 190, carbs: 28, protein: 2.5, fat: 7.5, fiber: 0.8 },
  { keywords: ['soup'], calories: 85, carbs: 11, protein: 3.5, fat: 2.5, fiber: 2.0 },
];

const PORTION_SCALE_MAP: Record<string, number> = {
  'half cup': 0.55,
  '1/2 cup': 0.55,
  '1 piece': 0.85,
  '2 pieces': 1.65,
  '1 cup': 1.0,
  '1 bowl': 1.15,
  '1 glass': 1.0,
  '1 plate': 1.35,
  '1 serving': 1.0,
};

export function estimateNutritionFromFoodName(
  rawName: string,
  portionLabel: string = '1 serving',
  isHomemade: boolean = true
): EstimatedNutrition {
  const name = rawName.trim().toLowerCase();
  if (!name) {
    return {
      caloriesEst: 0,
      carbsGEst: 0,
      proteinGEst: 0,
      fatGEst: 0,
      fiberGEst: 0,
      matchedKeywords: [],
    };
  }

  const matches: DishProfile[] = [];
  const matchedKeywords: string[] = [];

  for (const profile of INGREDIENT_AND_DISH_PROFILES) {
    const hit = profile.keywords.find((kw) => name.includes(kw));
    if (hit) {
      matches.push(profile);
      matchedKeywords.push(hit);
    }
  }

  let calories = 180;
  let carbs = 24;
  let protein = 5;
  let fat = 6.5;
  let fiber = 2.0;

  if (matches.length === 1) {
    const m = matches[0];
    calories = m.calories;
    carbs = m.carbs;
    protein = m.protein;
    fat = m.fat;
    fiber = m.fiber;
  } else if (matches.length > 1) {
    // Combine primary dish + secondary ingredients gently so combos like "Egg Fried Rice" or "Oats Milk" scale naturally
    const [first, ...rest] = matches;
    calories = first.calories + rest.reduce((sum, r) => sum + r.calories * 0.55, 0);
    carbs = first.carbs + rest.reduce((sum, r) => sum + r.carbs * 0.55, 0);
    protein = first.protein + rest.reduce((sum, r) => sum + r.protein * 0.65, 0);
    fat = first.fat + rest.reduce((sum, r) => sum + r.fat * 0.55, 0);
    fiber = first.fiber + rest.reduce((sum, r) => sum + r.fiber * 0.6, 0);
  }

  // Cooking style & preparation modifiers
  if (/(fried|butter|ghee|cream|cheese|mayo|crispy)/.test(name)) {
    calories *= 1.18;
    fat += 5.5;
  } else if (/(boiled|steamed|grilled|air fried|plain)/.test(name)) {
    calories *= 0.9;
    fat *= 0.75;
  }

  if (!isHomemade) {
    calories *= 1.14;
    fat *= 1.2;
  }

  const portionFactor = PORTION_SCALE_MAP[portionLabel.trim().toLowerCase()] ?? 1.0;

  const round1 = (n: number) => Math.max(0, Math.round(n * 10) / 10);

  return {
    caloriesEst: Math.max(10, Math.round(calories * portionFactor)),
    carbsGEst: round1(carbs * portionFactor),
    proteinGEst: round1(protein * portionFactor),
    fatGEst: round1(fat * portionFactor),
    fiberGEst: round1(fiber * portionFactor),
    matchedKeywords,
  };
}
