# Android Native Integration & Notifications

## Native Kotlin Components (`plugins/android/kotlin/`)

1. **`MyAIWidgetDbHelper.kt`**
   - Connects directly to `files/SQLite/myai.db`.
   - Reads today's hydration total & target, pending/taken medicine counts, meals & estimated calories, and pending tasks.
   - Respects `lock_screen_privacy`: masks medicine names when privacy mode is enabled.
   - Executes direct transactional writes (`logWater`, `actOnMedicine`, `logQuickFood`, `completeTask`) into `myai.db`.

2. **`MyAIWidgetProvider.kt`**
   - Extends `AppWidgetProvider` (`MyAI Quick Rhythm`).
   - Displays MyAI logo, today's date, Water total, Medicine status, Food shortcut, and Task count.
   - Includes a direct `+250` water quick-tap broadcast action plus four quick-action tiles launching `MyAIQuickActionActivity`.
   - Refreshes automatically whenever the React Native app mutates data (`MyAINativeModule.refreshWidgets()`).

3. **`MyAIQuickActionActivity.kt`**
   - Lightweight native Android dialog activity launched directly from home-screen widget tiles:
     - **Water**: `+150 ml`, `+250 ml`, `+500 ml`, custom ml input, or open full Hydration screen.
     - **Medicine**: Lists pending scheduled medicines with `Taken`, `Snooze`, and `Skip` buttons. Never auto-marks taken.
     - **Food**: Lists recent/favorite foods for one-tap logging into the current meal slot, or opens the full Food Tracker.
     - **Tasks**: Lists today's pending tasks with one-tap completion, or opens the full Task List.

4. **`MyAINativeModule.kt` & `MyAINativePackage.kt`**
   - Registered in `MainApplication.kt` via `plugins/withMyAINativeAndroid.js`.
   - Bridges widget refresh, `AlarmManager.canScheduleExactAlarms()`, exact alarm settings intent, battery optimization exemption status/settings intent, and Android dynamic App Shortcuts (`ShortcutManagerCompat`).

5. **`MyAIBootReceiver.kt`**
   - Handles `BOOT_COMPLETED`, `MY_PACKAGE_REPLACED`, `TIMEZONE_CHANGED`, `TIME_CHANGED`, and `DATE_CHANGED` to refresh widget state immediately.

## Notification Engine (`src/notifications/notificationEngine.ts`)

- **7 Dedicated Android Channels**: `myai-medicine`, `myai-hydration`, `myai-wakeup`, `myai-movement`, `myai-tasks`, `myai-habits`, `myai-evening`.
- **Interactive Action Categories**:
  - Medicine: `Taken`, `Snooze 15m`, `Skip`
  - Wake-up: `I'm awake`, `Snooze`, `Not now`
  - Movement: `Done`, `Snooze 15m`, `Skip today`
  - Hydration: `+250 ml`, `Later`
- **Duplicate Prevention & Quiet Hours**: Cancels existing managed triggers before rescheduling, skips slots inside quiet hours, and suppresses hydration reminders once the daily target is reached.

## Documented Android Limitations

- **Delivery Timing**: Android Doze mode, OEM battery savers (Xiaomi/MIUI, Samsung, OnePlus, Vivo, Oppo), and revoked `SCHEDULE_EXACT_ALARM` permission can delay or batch background notifications. MyAI does not claim guaranteed exact-second delivery and provides in-app permission & battery optimization links in Settings.
- **Widget Update Cadence**: Android's `updatePeriodMillis` system alarm runs at most every 30 minutes when idle. MyAI supplements this with immediate `refreshWidgets()` calls from both the app and widget actions, plus `BOOT_COMPLETED`/`DATE_CHANGED` broadcasts.
- **Reference Alarm Only**: MyAI never reads or modifies the Android Clock app's alarms; wake-up check-ins rely on the user's manually entered reference time.
