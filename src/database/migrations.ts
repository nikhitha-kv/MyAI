import type { SQLiteDatabase } from 'expo-sqlite';

export const CURRENT_SCHEMA_VERSION = 2;

export interface MigrationStep {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: MigrationStep[] = [
  {
    version: 1,
    name: 'initial_myai_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS user_profile (
        id INTEGER PRIMARY KEY NOT NULL,
        display_name TEXT NOT NULL DEFAULT 'Friend',
        height_cm REAL NOT NULL DEFAULT 164,
        starting_weight_kg REAL NOT NULL DEFAULT 106,
        current_weight_kg REAL NOT NULL DEFAULT 106,
        first_milestone_kg REAL NOT NULL DEFAULT 80,
        second_milestone_kg REAL NOT NULL DEFAULT 65,
        goal_weight_kg REAL NOT NULL DEFAULT 65,
        maintenance_mode INTEGER NOT NULL DEFAULT 0,
        theme_preference TEXT NOT NULL DEFAULT 'pastel_green',
        language TEXT NOT NULL DEFAULT 'tanglish',
        wake_reference_time TEXT NOT NULL DEFAULT '07:30',
        sleep_target_time TEXT NOT NULL DEFAULT '22:30',
        work_start_time TEXT NOT NULL DEFAULT '09:30',
        work_end_time TEXT NOT NULL DEFAULT '18:30',
        work_days TEXT NOT NULL DEFAULT '[1,2,3,4,5]',
        hydration_target_ml INTEGER NOT NULL DEFAULT 2500,
        gamification_enabled INTEGER NOT NULL DEFAULT 1,
        menstrual_tracking_enabled INTEGER NOT NULL DEFAULT 1,
        lock_screen_privacy INTEGER NOT NULL DEFAULT 1,
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        dashboard_sections TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS food_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        name TEXT NOT NULL,
        name_tanglish TEXT,
        category TEXT NOT NULL DEFAULT 'any',
        default_portion_label TEXT NOT NULL DEFAULT '1 serving',
        calories_est REAL NOT NULL DEFAULT 0,
        carbs_g_est REAL NOT NULL DEFAULT 0,
        protein_g_est REAL NOT NULL DEFAULT 0,
        fat_g_est REAL NOT NULL DEFAULT 0,
        fiber_g_est REAL NOT NULL DEFAULT 0,
        is_homemade INTEGER NOT NULL DEFAULT 1,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        is_custom INTEGER NOT NULL DEFAULT 0,
        use_count INTEGER NOT NULL DEFAULT 0,
        last_used_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_food_items_category ON food_items(category);

      CREATE TABLE IF NOT EXISTS meal_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL,
        meal_type TEXT NOT NULL,
        food_item_id INTEGER REFERENCES food_items(id) ON DELETE SET NULL,
        food_name TEXT NOT NULL,
        portion_label TEXT NOT NULL,
        quantity REAL NOT NULL DEFAULT 1,
        calories_est REAL NOT NULL DEFAULT 0,
        carbs_g_est REAL NOT NULL DEFAULT 0,
        protein_g_est REAL NOT NULL DEFAULT 0,
        fat_g_est REAL NOT NULL DEFAULT 0,
        fiber_g_est REAL NOT NULL DEFAULT 0,
        is_homemade INTEGER NOT NULL DEFAULT 1,
        notes TEXT,
        logged_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_meal_logs_date ON meal_logs(date_key);

      CREATE TABLE IF NOT EXISTS weight_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL,
        weight_kg REAL NOT NULL,
        waist_cm REAL,
        hip_cm REAL,
        notes TEXT,
        logged_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(date_key);

      CREATE TABLE IF NOT EXISTS hydration_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL,
        amount_ml INTEGER NOT NULL,
        logged_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_hydration_logs_date ON hydration_logs(date_key);

      CREATE TABLE IF NOT EXISTS medicines (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        name TEXT NOT NULL,
        dosage_label TEXT,
        timing_label TEXT NOT NULL DEFAULT 'after_food',
        schedule_time TEXT NOT NULL,
        frequency TEXT NOT NULL DEFAULT 'daily',
        active_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
        start_date TEXT NOT NULL,
        end_date TEXT,
        instructions TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_followup INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS medicine_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        medicine_id INTEGER NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
        date_key TEXT NOT NULL,
        scheduled_time TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        actual_taken_at TEXT,
        snooze_count INTEGER NOT NULL DEFAULT 0,
        snoozed_until TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_medicine_logs_date ON medicine_logs(date_key, medicine_id);

      CREATE TABLE IF NOT EXISTS sleep_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL,
        bedtime_iso TEXT,
        wake_time_iso TEXT,
        duration_minutes INTEGER NOT NULL DEFAULT 0,
        quality_rating INTEGER NOT NULL DEFAULT 3,
        wake_checkin_status TEXT NOT NULL DEFAULT 'pending',
        notes TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sleep_logs_date ON sleep_logs(date_key);

      CREATE TABLE IF NOT EXISTS wake_checkin_config (
        id INTEGER PRIMARY KEY NOT NULL,
        alarm_time TEXT NOT NULL DEFAULT '07:30',
        active_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
        checkin_delay_min INTEGER NOT NULL DEFAULT 2,
        followup_delay_min INTEGER NOT NULL DEFAULT 5,
        max_followups INTEGER NOT NULL DEFAULT 2,
        enabled INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS menstrual_cycles (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT,
        cycle_length_days INTEGER,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_menstrual_cycles_start ON menstrual_cycles(start_date);

      CREATE TABLE IF NOT EXISTS menstrual_daily_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL UNIQUE,
        cycle_id INTEGER REFERENCES menstrual_cycles(id) ON DELETE SET NULL,
        flow_level TEXT NOT NULL DEFAULT 'none',
        pain_level INTEGER NOT NULL DEFAULT 0,
        mood TEXT,
        symptoms TEXT NOT NULL DEFAULT '[]',
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_menstrual_daily_date ON menstrual_daily_logs(date_key);

      CREATE TABLE IF NOT EXISTS movement_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        date_key TEXT NOT NULL,
        status TEXT NOT NULL,
        duration_min INTEGER NOT NULL DEFAULT 5,
        activity_label TEXT,
        logged_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_movement_logs_date ON movement_logs(date_key);

      CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        title TEXT NOT NULL,
        title_tanglish TEXT,
        icon_name TEXT NOT NULL DEFAULT 'sparkles-outline',
        frequency TEXT NOT NULL DEFAULT 'daily',
        target_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
        reminder_time TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS habit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
        date_key TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 1,
        completed_at TEXT,
        notes TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date_key, habit_id);

      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'personal',
        due_date TEXT,
        due_time TEXT,
        priority TEXT NOT NULL DEFAULT 'medium',
        notes TEXT,
        reminder_at TEXT,
        recurrence TEXT NOT NULL DEFAULT 'none',
        is_completed INTEGER NOT NULL DEFAULT 0,
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date, is_completed);

      CREATE TABLE IF NOT EXISTS notification_preferences (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        channel_key TEXT NOT NULL UNIQUE,
        enabled INTEGER NOT NULL DEFAULT 1,
        interval_minutes INTEGER,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        quiet_start TEXT NOT NULL,
        quiet_end TEXT NOT NULL,
        active_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
        pause_until TEXT,
        custom_message TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notification_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        notification_id TEXT NOT NULL,
        channel_key TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        scheduled_for TEXT NOT NULL,
        status TEXT NOT NULL,
        action_taken TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_notif_history_created ON notification_history(created_at);

      CREATE TABLE IF NOT EXISTS backup_metadata (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        backup_type TEXT NOT NULL,
        file_name TEXT NOT NULL,
        record_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: 'myai_2_0_companion_and_presets',
    sql: `
      ALTER TABLE user_profile ADD COLUMN hydration_presets_ml TEXT NOT NULL DEFAULT '[15,30,50,100,250]';
      ALTER TABLE user_profile ADD COLUMN reduced_motion INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE user_profile ADD COLUMN ai_cloud_enabled INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE user_profile ADD COLUMN ai_model TEXT NOT NULL DEFAULT 'qwen/qwen3.8-flash';

      UPDATE user_profile
      SET theme_preference = 'pastel_dream'
      WHERE theme_preference IN ('mixed_pastel', 'lavender_peach', 'pastel_green');

      CREATE TABLE IF NOT EXISTS ai_conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        conversation_id INTEGER NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        intent TEXT,
        action_payload TEXT,
        action_status TEXT NOT NULL DEFAULT 'none',
        is_offline INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON ai_messages(conversation_id, created_at);

      CREATE TABLE IF NOT EXISTS ai_memory (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        memory_key TEXT NOT NULL UNIQUE,
        memory_value TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'note',
        updated_at TEXT NOT NULL
      );
    `,
  },
];

export async function runMigrations(db: SQLiteDatabase): Promise<number> {
  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  for (const step of MIGRATIONS) {
    if (step.version > currentVersion) {
      await db.withExclusiveTransactionAsync(async () => {
        await db.execAsync(step.sql);
        await db.execAsync(`PRAGMA user_version = ${step.version}`);
      });
    }
  }

  return CURRENT_SCHEMA_VERSION;
}
