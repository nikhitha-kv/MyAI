import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const userProfile = sqliteTable('user_profile', {
  id: integer('id').primaryKey(),
  displayName: text('display_name').notNull().default('Friend'),
  heightCm: real('height_cm').notNull().default(164),
  startingWeightKg: real('starting_weight_kg').notNull().default(106),
  currentWeightKg: real('current_weight_kg').notNull().default(106),
  firstMilestoneKg: real('first_milestone_kg').notNull().default(80),
  secondMilestoneKg: real('second_milestone_kg').notNull().default(65),
  goalWeightKg: real('goal_weight_kg').notNull().default(65),
  maintenanceMode: integer('maintenance_mode').notNull().default(0),
  themePreference: text('theme_preference').notNull().default('pastel_dream'),
  language: text('language').notNull().default('en'),
  wakeReferenceTime: text('wake_reference_time').notNull().default('07:30'),
  sleepTargetTime: text('sleep_target_time').notNull().default('22:30'),
  workStartTime: text('work_start_time').notNull().default('09:30'),
  workEndTime: text('work_end_time').notNull().default('18:30'),
  workDays: text('work_days').notNull().default('[1,2,3,4,5]'),
  hydrationTargetMl: integer('hydration_target_ml').notNull().default(2500),
  hydrationPresetsMl: text('hydration_presets_ml').notNull().default('[15,30,50,100,250]'),
  gamificationEnabled: integer('gamification_enabled').notNull().default(1),
  reducedMotion: integer('reduced_motion').notNull().default(0),
  menstrualTrackingEnabled: integer('menstrual_tracking_enabled').notNull().default(1),
  lockScreenPrivacy: integer('lock_screen_privacy').notNull().default(1),
  aiCloudEnabled: integer('ai_cloud_enabled').notNull().default(0),
  aiModel: text('ai_model').notNull().default('qwen/qwen3.8-flash'),
  onboardingCompleted: integer('onboarding_completed').notNull().default(0),
  dashboardSections: text('dashboard_sections').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const foodItems = sqliteTable(
  'food_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    nameTanglish: text('name_tanglish'),
    category: text('category').notNull().default('any'),
    defaultPortionLabel: text('default_portion_label').notNull().default('1 serving'),
    caloriesEst: real('calories_est').notNull().default(0),
    carbsGEst: real('carbs_g_est').notNull().default(0),
    proteinGEst: real('protein_g_est').notNull().default(0),
    fatGEst: real('fat_g_est').notNull().default(0),
    fiberGEst: real('fiber_g_est').notNull().default(0),
    isHomemade: integer('is_homemade').notNull().default(1),
    isFavorite: integer('is_favorite').notNull().default(0),
    isCustom: integer('is_custom').notNull().default(0),
    useCount: integer('use_count').notNull().default(0),
    lastUsedAt: text('last_used_at'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_food_items_category').on(table.category)]
);

export const mealLogs = sqliteTable(
  'meal_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull(),
    mealType: text('meal_type').notNull(),
    foodItemId: integer('food_item_id').references(() => foodItems.id, { onDelete: 'set null' }),
    foodName: text('food_name').notNull(),
    portionLabel: text('portion_label').notNull(),
    quantity: real('quantity').notNull().default(1),
    caloriesEst: real('calories_est').notNull().default(0),
    carbsGEst: real('carbs_g_est').notNull().default(0),
    proteinGEst: real('protein_g_est').notNull().default(0),
    fatGEst: real('fat_g_est').notNull().default(0),
    fiberGEst: real('fiber_g_est').notNull().default(0),
    isHomemade: integer('is_homemade').notNull().default(1),
    notes: text('notes'),
    loggedAt: text('logged_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_meal_logs_date').on(table.dateKey)]
);

export const weightLogs = sqliteTable(
  'weight_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull(),
    weightKg: real('weight_kg').notNull(),
    waistCm: real('waist_cm'),
    hipCm: real('hip_cm'),
    notes: text('notes'),
    loggedAt: text('logged_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_weight_logs_date').on(table.dateKey)]
);

export const hydrationLogs = sqliteTable(
  'hydration_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull(),
    amountMl: integer('amount_ml').notNull(),
    loggedAt: text('logged_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_hydration_logs_date').on(table.dateKey)]
);

export const medicines = sqliteTable('medicines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  dosageLabel: text('dosage_label'),
  timingLabel: text('timing_label').notNull().default('after_food'),
  scheduleTime: text('schedule_time').notNull(),
  frequency: text('frequency').notNull().default('daily'),
  activeDays: text('active_days').notNull().default('[0,1,2,3,4,5,6]'),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  instructions: text('instructions'),
  isActive: integer('is_active').notNull().default(1),
  isFollowup: integer('is_followup').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const medicineLogs = sqliteTable(
  'medicine_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    medicineId: integer('medicine_id')
      .notNull()
      .references(() => medicines.id, { onDelete: 'cascade' }),
    dateKey: text('date_key').notNull(),
    scheduledTime: text('scheduled_time').notNull(),
    status: text('status').notNull().default('pending'),
    actualTakenAt: text('actual_taken_at'),
    snoozeCount: integer('snooze_count').notNull().default(0),
    snoozedUntil: text('snoozed_until'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_medicine_logs_date').on(table.dateKey, table.medicineId)]
);

export const sleepLogs = sqliteTable(
  'sleep_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull(),
    bedtimeIso: text('bedtime_iso'),
    wakeTimeIso: text('wake_time_iso'),
    durationMinutes: integer('duration_minutes').notNull().default(0),
    qualityRating: integer('quality_rating').notNull().default(3),
    wakeCheckinStatus: text('wake_checkin_status').notNull().default('pending'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_sleep_logs_date').on(table.dateKey)]
);

export const wakeCheckinConfig = sqliteTable('wake_checkin_config', {
  id: integer('id').primaryKey(),
  alarmTime: text('alarm_time').notNull().default('07:30'),
  activeDays: text('active_days').notNull().default('[0,1,2,3,4,5,6]'),
  checkinDelayMin: integer('checkin_delay_min').notNull().default(2),
  followupDelayMin: integer('followup_delay_min').notNull().default(5),
  maxFollowups: integer('max_followups').notNull().default(2),
  enabled: integer('enabled').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
});

export const menstrualCycles = sqliteTable(
  'menstrual_cycles',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    cycleLengthDays: integer('cycle_length_days'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_menstrual_cycles_start').on(table.startDate)]
);

export const menstrualDailyLogs = sqliteTable(
  'menstrual_daily_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull().unique(),
    cycleId: integer('cycle_id').references(() => menstrualCycles.id, { onDelete: 'set null' }),
    flowLevel: text('flow_level').notNull().default('none'),
    painLevel: integer('pain_level').notNull().default(0),
    mood: text('mood'),
    symptoms: text('symptoms').notNull().default('[]'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_menstrual_daily_date').on(table.dateKey)]
);

export const movementLogs = sqliteTable(
  'movement_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dateKey: text('date_key').notNull(),
    status: text('status').notNull(),
    durationMin: integer('duration_min').notNull().default(5),
    activityLabel: text('activity_label'),
    loggedAt: text('logged_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_movement_logs_date').on(table.dateKey)]
);

export const habits = sqliteTable('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  titleTanglish: text('title_tanglish'),
  iconName: text('icon_name').notNull().default('sparkles-outline'),
  frequency: text('frequency').notNull().default('daily'),
  targetDays: text('target_days').notNull().default('[0,1,2,3,4,5,6]'),
  reminderTime: text('reminder_time'),
  isActive: integer('is_active').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    dateKey: text('date_key').notNull(),
    completed: integer('completed').notNull().default(1),
    completedAt: text('completed_at'),
    notes: text('notes'),
  },
  (table) => [index('idx_habit_logs_date').on(table.dateKey, table.habitId)]
);

export const tasks = sqliteTable(
  'tasks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    category: text('category').notNull().default('personal'),
    dueDate: text('due_date'),
    dueTime: text('due_time'),
    priority: text('priority').notNull().default('medium'),
    notes: text('notes'),
    reminderAt: text('reminder_at'),
    recurrence: text('recurrence').notNull().default('none'),
    isCompleted: integer('is_completed').notNull().default(0),
    completedAt: text('completed_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_tasks_due').on(table.dueDate, table.isCompleted)]
);

export const notificationPreferences = sqliteTable('notification_preferences', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  channelKey: text('channel_key').notNull().unique(),
  enabled: integer('enabled').notNull().default(1),
  intervalMinutes: integer('interval_minutes'),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  quietStart: text('quiet_start').notNull(),
  quietEnd: text('quiet_end').notNull(),
  activeDays: text('active_days').notNull().default('[0,1,2,3,4,5,6]'),
  pauseUntil: text('pause_until'),
  customMessage: text('custom_message'),
  updatedAt: text('updated_at').notNull(),
});

export const notificationHistory = sqliteTable(
  'notification_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    notificationId: text('notification_id').notNull(),
    channelKey: text('channel_key').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    scheduledFor: text('scheduled_for').notNull(),
    status: text('status').notNull(),
    actionTaken: text('action_taken'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_notif_history_created').on(table.createdAt)]
);

export const backupMetadata = sqliteTable('backup_metadata', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  backupType: text('backup_type').notNull(),
  fileName: text('file_name').notNull(),
  recordCount: integer('record_count').notNull().default(0),
  status: text('status').notNull(),
  createdAt: text('created_at').notNull(),
});

export const aiConversations = sqliteTable('ai_conversations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const aiMessages = sqliteTable(
  'ai_messages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    conversationId: integer('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    intent: text('intent'),
    actionPayload: text('action_payload'),
    actionStatus: text('action_status').notNull().default('none'),
    isOffline: integer('is_offline').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_ai_messages_conv').on(table.conversationId, table.createdAt)]
);

export const aiMemory = sqliteTable('ai_memory', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  memoryKey: text('memory_key').notNull().unique(),
  memoryValue: text('memory_value').notNull(),
  category: text('category').notNull().default('note'),
  updatedAt: text('updated_at').notNull(),
});
