export type ThemeId =
  | 'pastel_dream'
  | 'dark_aqua'
  | 'butterfly_garden'
  | 'galaxy';

export type LegacyThemeId =
  | 'mixed_pastel'
  | 'lavender_peach'
  | 'pastel_green';

export type ThemePreference = 'system' | ThemeId | LegacyThemeId;

export type CompanionMood =
  | 'idle'
  | 'thinking'
  | 'talking'
  | 'happy'
  | 'encouraging'
  | 'reminding'
  | 'sleeping'
  | 'celebrating';

export type LanguageCode = 'en' | 'tanglish';

export type MealType = 'breakfast' | 'lunch' | 'evening' | 'dinner';

export type TaskCategory = 'personal' | 'work' | 'health' | 'home' | 'other';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export type MedicineTimingLabel =
  | 'before_food'
  | 'after_food'
  | 'empty_stomach'
  | 'bedtime'
  | 'custom';

export type MedicineLogStatus =
  | 'pending'
  | 'taken'
  | 'snoozed'
  | 'skipped'
  | 'missed';

export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

export type MenstrualMood =
  | 'calm'
  | 'happy'
  | 'tired'
  | 'irritable'
  | 'anxious'
  | 'low';

export type ButterflyStage =
  | 'initial'
  | 'growing'
  | 'blooming'
  | 'flourishing';

export type DashboardSectionId =
  | 'progress'
  | 'quick_actions'
  | 'schedule'
  | 'food_hydration'
  | 'weight_journey'
  | 'habits_movement'
  | 'insight';

export interface DashboardSectionConfig {
  id: DashboardSectionId;
  visible: boolean;
  order: number;
}

export interface UserProfile {
  id: number;
  displayName: string;
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  firstMilestoneKg: number;
  secondMilestoneKg: number;
  goalWeightKg: number;
  maintenanceMode: boolean;
  themePreference: ThemePreference;
  language: LanguageCode;
  wakeReferenceTime: string;
  sleepTargetTime: string;
  workStartTime: string;
  workEndTime: string;
  workDays: number[];
  hydrationTargetMl: number;
  hydrationPresetsMl: number[];
  gamificationEnabled: boolean;
  reducedMotion: boolean;
  menstrualTrackingEnabled: boolean;
  lockScreenPrivacy: boolean;
  aiCloudEnabled: boolean;
  aiModel: string;
  onboardingCompleted: boolean;
  dashboardSections: DashboardSectionConfig[];
  createdAt: string;
  updatedAt: string;
}

export interface FoodItem {
  id: number;
  name: string;
  nameTanglish: string | null;
  category: MealType | 'any';
  defaultPortionLabel: string;
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
  isHomemade: boolean;
  isFavorite: boolean;
  isCustom: boolean;
  useCount: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface MealLog {
  id: number;
  dateKey: string;
  mealType: MealType;
  foodItemId: number | null;
  foodName: string;
  portionLabel: string;
  quantity: number;
  caloriesEst: number;
  carbsGEst: number;
  proteinGEst: number;
  fatGEst: number;
  fiberGEst: number;
  isHomemade: boolean;
  notes: string | null;
  loggedAt: string;
  createdAt: string;
}

export interface WeightLog {
  id: number;
  dateKey: string;
  weightKg: number;
  waistCm: number | null;
  hipCm: number | null;
  notes: string | null;
  loggedAt: string;
  createdAt: string;
}

export interface HydrationLog {
  id: number;
  dateKey: string;
  amountMl: number;
  loggedAt: string;
  createdAt: string;
}

export interface Medicine {
  id: number;
  name: string;
  dosageLabel: string | null;
  timingLabel: MedicineTimingLabel;
  scheduleTime: string;
  frequency: 'daily' | 'custom_days';
  activeDays: number[];
  startDate: string;
  endDate: string | null;
  instructions: string | null;
  isActive: boolean;
  isFollowup: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MedicineLog {
  id: number;
  medicineId: number;
  dateKey: string;
  scheduledTime: string;
  status: MedicineLogStatus;
  actualTakenAt: string | null;
  snoozeCount: number;
  snoozedUntil: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MedicineWithTodayStatus extends Medicine {
  todayLog: MedicineLog | null;
  effectiveStatus: MedicineLogStatus;
}

export interface WakeCheckinConfig {
  id: number;
  alarmTime: string;
  activeDays: number[];
  checkinDelayMin: number;
  followupDelayMin: number;
  maxFollowups: number;
  enabled: boolean;
  updatedAt: string;
}

export interface SleepLog {
  id: number;
  dateKey: string;
  bedtimeIso: string | null;
  wakeTimeIso: string | null;
  durationMinutes: number;
  qualityRating: number;
  wakeCheckinStatus: 'pending' | 'awake' | 'snoozed' | 'dismissed';
  notes: string | null;
  createdAt: string;
}

export interface MenstrualCycle {
  id: number;
  startDate: string;
  endDate: string | null;
  cycleLengthDays: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MenstrualDailyLog {
  id: number;
  dateKey: string;
  cycleId: number | null;
  flowLevel: FlowLevel;
  painLevel: number;
  mood: MenstrualMood | null;
  symptoms: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MovementLog {
  id: number;
  dateKey: string;
  status: 'done' | 'snoozed' | 'skipped';
  durationMin: number;
  activityLabel: string | null;
  loggedAt: string;
  createdAt: string;
}

export interface Habit {
  id: number;
  title: string;
  titleTanglish: string | null;
  iconName: string;
  frequency: 'daily' | 'weekly';
  targetDays: number[];
  reminderTime: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface HabitLog {
  id: number;
  habitId: number;
  dateKey: string;
  completed: boolean;
  completedAt: string | null;
  notes: string | null;
}

export interface HabitWithStatus extends Habit {
  completedToday: boolean;
  weeklyCount: number;
  totalCompleted: number;
}

export interface TaskItem {
  id: number;
  title: string;
  category: TaskCategory;
  dueDate: string | null;
  dueTime: string | null;
  priority: TaskPriority;
  notes: string | null;
  reminderAt: string | null;
  recurrence: TaskRecurrence;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannelKey =
  | 'medicine'
  | 'hydration'
  | 'wakeup'
  | 'movement'
  | 'tasks'
  | 'habits'
  | 'evening';

export interface NotificationPreference {
  id: number;
  channelKey: NotificationChannelKey;
  enabled: boolean;
  intervalMinutes: number | null;
  startTime: string;
  endTime: string;
  quietStart: string;
  quietEnd: string;
  activeDays: number[];
  pauseUntil: string | null;
  customMessage: string | null;
  updatedAt: string;
}

export interface NotificationHistoryItem {
  id: number;
  notificationId: string;
  channelKey: NotificationChannelKey;
  title: string;
  body: string;
  scheduledFor: string;
  status: 'scheduled' | 'delivered' | 'acted' | 'cancelled' | 'snoozed' | 'skipped';
  actionTaken: string | null;
  createdAt: string;
}

export interface BackupMetadata {
  id: number;
  backupType: 'json' | 'csv' | 'drive';
  fileName: string;
  recordCount: number;
  status: string;
  createdAt: string;
}

export interface AIConversation {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AIMessageRecord {
  id: number;
  conversationId: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  intent: string | null;
  actionPayload: string | null;
  actionStatus: 'none' | 'pending_confirmation' | 'confirmed' | 'cancelled' | 'executed';
  isOffline: boolean;
  createdAt: string;
}

export interface AIMemoryItem {
  id: number;
  memoryKey: string;
  memoryValue: string;
  category: 'preference' | 'routine' | 'goal' | 'note';
  updatedAt: string;
}
