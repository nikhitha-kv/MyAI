# MyAI Database Documentation

## Storage Engine
- **Engine**: SQLite (`myai.db` inside `context.filesDir/SQLite/myai.db` on Android)
- **JS Layer**: `expo-sqlite` + `drizzle-orm/sqlite-core`
- **Concurrency & Integrity**: `PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`
- **Migrations**: Versioned via `PRAGMA user_version` inside `src/database/migrations.ts` using exclusive transactions (`withExclusiveTransactionAsync`).

## Tables

| Table | Purpose | Key Constraints / Indexes |
|---|---|---|
| `user_profile` | Singleton profile, targets, theme, language, privacy & dashboard layout | `id = 1` primary key |
| `food_items` | Starter Indian food library + user custom foods, favorites & usage counts | `idx_food_items_category` |
| `meal_logs` | Timestamped meal entries with household macro estimates & homemade flag | FK -> `food_items.id` (`ON DELETE SET NULL`), `idx_meal_logs_date` |
| `weight_logs` | Weight history, optional waist/hip & personal notes | `idx_weight_logs_date` |
| `hydration_logs` | One-tap & custom water entries in ml | `idx_hydration_logs_date` |
| `medicines` | User-configured medicine schedules & optional follow-up slots | Active flag, start/end dates |
| `medicine_logs` | Explicit Taken / Snoozed / Skipped records with timestamps & snooze count | FK -> `medicines.id` (`ON DELETE CASCADE`), `idx_medicine_logs_date` |
| `sleep_logs` | Manual sleep duration, quality rating & wake check-in status | `idx_sleep_logs_date` |
| `wake_checkin_config` | Manual phone alarm reference time, delays & max follow-ups | `id = 1` singleton |
| `menstrual_cycles` | Period start/end dates & computed gap length | `idx_menstrual_cycles_start` |
| `menstrual_daily_logs` | Daily flow, pain (0–5), mood, symptoms JSON & notes | Unique `date_key`, FK -> `menstrual_cycles.id` |
| `movement_logs` | Workday movement break status (`done`/`snoozed`/`skipped`) & duration | `idx_movement_logs_date` |
| `habits` | Daily/weekly habits with optional Tanglish label & reminder time | `sort_order` |
| `habit_logs` | Per-date habit completions | FK -> `habits.id` (`ON DELETE CASCADE`), `idx_habit_logs_date` |
| `tasks` | Personal/Work/Health/Home/Other tasks with priority & recurrence | `idx_tasks_due` |
| `notification_preferences` | Per-channel schedule window, quiet hours, interval & pause state | Unique `channel_key` |
| `notification_history` | Local audit trail of scheduled/acted notifications | `idx_notif_history_created` |
| `backup_metadata` | Record of JSON/CSV exports and restores | Auto-increment ID |
