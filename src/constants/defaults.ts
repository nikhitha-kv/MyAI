import { DashboardSectionConfig, NotificationChannelKey } from '@/types';

export const DEFAULT_DASHBOARD_SECTIONS: DashboardSectionConfig[] = [
  { id: 'progress', visible: true, order: 0 },
  { id: 'quick_actions', visible: true, order: 1 },
  { id: 'schedule', visible: true, order: 2 },
  { id: 'food_hydration', visible: true, order: 3 },
  { id: 'weight_journey', visible: true, order: 4 },
  { id: 'habits_movement', visible: true, order: 5 },
  { id: 'insight', visible: true, order: 6 },
];

export const DEFAULT_PROFILE_VALUES = {
  displayName: 'Friend',
  heightCm: 164,
  startingWeightKg: 106,
  currentWeightKg: 106,
  firstMilestoneKg: 80,
  secondMilestoneKg: 65,
  goalWeightKg: 65,
  maintenanceMode: false,
  themePreference: 'pastel_dream' as const,
  language: 'en' as const,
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
  onboardingCompleted: false,
};

export const PORTION_PRESETS = [
  { label: '1 piece', multiplier: 1 },
  { label: '2 pieces', multiplier: 2 },
  { label: 'Half cup', multiplier: 0.5 },
  { label: '1 cup', multiplier: 1 },
  { label: '1 plate', multiplier: 1 },
  { label: '1 serving', multiplier: 1 },
] as const;

export const WATER_PRESETS_ML = [15, 30, 50, 100, 250] as const;

export const WATER_PRESET_LABELS: Record<number, string> = {
  15: 'One sip',
  30: 'Small sip',
  50: 'Few sips',
  100: 'Half glass',
  250: 'One glass',
  500: 'Two glasses',
};

export const DEFAULT_HABITS_SEED = [
  {
    title: 'Wake up on time',
    titleTanglish: 'Time-ku ezhundhudu',
    iconName: 'sunny-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '07:35',
  },
  {
    title: 'Eat breakfast',
    titleTanglish: 'Breakfast saapdu',
    iconName: 'cafe-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '09:00',
  },
  {
    title: 'Drink water regularly',
    titleTanglish: 'Konjam water kudichiko',
    iconName: 'water-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: null,
  },
  {
    title: 'Take scheduled medicine',
    titleTanglish: 'Medicine eduthuko',
    iconName: 'medkit-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: null,
  },
  {
    title: 'Move regularly during work',
    titleTanglish: 'Konjam nadandhutu vaa',
    iconName: 'walk-outline',
    frequency: 'daily' as const,
    targetDays: [1, 2, 3, 4, 5],
    reminderTime: null,
  },
  {
    title: 'Complete a short walk',
    titleTanglish: 'Short walk poitu vaa',
    iconName: 'footsteps-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '18:30',
  },
  {
    title: 'Sleep on time',
    titleTanglish: 'Time-ku thoongu',
    iconName: 'moon-outline',
    frequency: 'daily' as const,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '22:30',
  },
];

export const DEFAULT_NOTIFICATION_PREFS: {
  channelKey: NotificationChannelKey;
  enabled: boolean;
  intervalMinutes: number | null;
  startTime: string;
  endTime: string;
  quietStart: string;
  quietEnd: string;
  activeDays: number[];
  customMessage: string;
}[] = [
  {
    channelKey: 'medicine',
    enabled: true,
    intervalMinutes: null,
    startTime: '07:00',
    endTime: '22:30',
    quietStart: '23:00',
    quietEnd: '06:30',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: 'Medicine eduthutiya?',
  },
  {
    channelKey: 'hydration',
    enabled: true,
    intervalMinutes: 90,
    startTime: '08:30',
    endTime: '21:00',
    quietStart: '22:00',
    quietEnd: '07:30',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: 'Konjam water kudichacha?',
  },
  {
    channelKey: 'wakeup',
    enabled: true,
    intervalMinutes: null,
    startTime: '07:30',
    endTime: '09:00',
    quietStart: '22:30',
    quietEnd: '06:30',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: 'Good morning! Ezhundhutiya?',
  },
  {
    channelKey: 'movement',
    enabled: true,
    intervalMinutes: 60,
    startTime: '09:30',
    endTime: '18:30',
    quietStart: '21:00',
    quietEnd: '08:00',
    activeDays: [1, 2, 3, 4, 5],
    customMessage: 'Time for a small break! Konjam nadandhutu varalama?',
  },
  {
    channelKey: 'habits',
    enabled: true,
    intervalMinutes: null,
    startTime: '08:00',
    endTime: '21:30',
    quietStart: '22:30',
    quietEnd: '07:00',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: 'One step at a time — check your daily rhythm.',
  },
  {
    channelKey: 'tasks',
    enabled: true,
    intervalMinutes: null,
    startTime: '08:00',
    endTime: '21:00',
    quietStart: '22:30',
    quietEnd: '07:00',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: 'Gentle reminder for your pending task.',
  },
  {
    channelKey: 'evening',
    enabled: false,
    intervalMinutes: null,
    startTime: '20:30',
    endTime: '21:30',
    quietStart: '22:30',
    quietEnd: '07:00',
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    customMessage: "Today's progress looks good! Ready to wind down?",
  },
];

export const EXAMPLE_MEDICINE_SLOTS = [
  { label: 'Morning before food', time: '08:55', timingLabel: 'before_food' as const, isFollowup: false },
  { label: 'Morning after food', time: '09:10', timingLabel: 'after_food' as const, isFollowup: false },
  { label: 'Lunch before food', time: '13:00', timingLabel: 'before_food' as const, isFollowup: false },
  { label: 'Lunch after food', time: '14:30', timingLabel: 'after_food' as const, isFollowup: false },
  { label: 'Afternoon follow-up', time: '15:00', timingLabel: 'after_food' as const, isFollowup: true },
  { label: 'Dinner before food', time: '20:30', timingLabel: 'before_food' as const, isFollowup: false },
  { label: 'Dinner after food', time: '21:15', timingLabel: 'after_food' as const, isFollowup: false },
];

export const MENSTRUAL_SYMPTOM_OPTIONS = [
  'cramps',
  'bloating',
  'fatigue',
  'headache',
  'backache',
  'cravings',
  'acne',
  'mood_swings',
  'hair_fall',
  'sleep_disturbance',
] as const;
