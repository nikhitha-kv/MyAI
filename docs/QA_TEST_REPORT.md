# MyAI QA & Verification Report

**Version Tested:** `1.0.0` (`versionCode: 1`, `com.myai.companion`)  
**Date:** 2026-12-17  
**Environment:** Windows, Node v24.15.0, Expo SDK 58, Android Gradle Plugin + NDK 27.1.12297006

---

## Summary

| Category | Status | Scope & Notes |
|---|---|---|
| TypeScript Strict Check (`tsc --noEmit`) | **PASSED** | 0 type errors across all app, database, store, notification, and test files |
| ESLint (`expo lint`) | **PASSED** | 0 errors, 0 warnings across `src/` |
| Automated Unit & Logic Tests (`jest`) | **PASSED** | 4 suites, 18 tests passed (`calculations`, `dateAndScheduling`, `insightsAndBackup`, `databaseInMemory`) |
| SQLite Schema & Migration Test | **PASSED** | Verified against real in-memory SQLite (`node:sqlite`): `PRAGMA user_version = 1`, FK cascades, unique constraints, CRUD |
| Metro Production Hermes Bundle (`expo export`) | **PASSED** | 2,158 modules + 46 font/image assets bundled cleanly into `.hbc` (6.3 MB) |
| Android Debug APK (`assembleDebug`) | **PASSED** | Compiled Kotlin widget, native module, boot receiver, and C++ TurboModules (`dist/MyAI-debug.apk`, 138,217,873 bytes) |
| Android Signed Release APK (`assembleRelease`) | **PASSED** | R8-minified, Lint-Vital verified, signed APK (`dist/MyAI-release.apk`, 61,383,514 bytes) |
| APK Signature & Manifest Verification (`apksigner`, `aapt2`) | **PASSED** | Signed by `CN=MyAI Companion, OU=Mobile, O=MyAI, L=Chennai, ST=TN, C=IN` (SHA-256 `a3f8bac9...`); `package='com.myai.companion'`, `application-label='MyAI'` |
| Physical Android Device Tests | **NOT TESTED** | No physical Android phone was connected via ADB (`adb devices -l` returned empty) during this build session |

---

## Automated Tests Passed (18 / 18)

1. `src/__tests__/calculations.test.ts`
   - Food portion scaling (half, single, double portions) and daily macro summation
   - Weight progress across 106 kg → 80 kg → 65 kg → maintenance mode, weekly & monthly deltas
   - Task recurrence next-due-date (`daily`, `weekly`, `monthly`, `none`) and overdue detection
   - Daily rhythm score and Butterfly Companion evolution stage mapping
2. `src/__tests__/dateAndScheduling.test.ts`
   - Sleep duration across midnight (`22:45` → `07:30` = 525 min)
   - Wake check-in delay arithmetic across midnight
   - Hydration/movement reminder slot generation respecting quiet hours
   - Overnight quiet-hour range checks and 7-column month calendar grids
3. `src/__tests__/insightsAndBackup.test.ts`
   - Resolution for all 4 themes (`pastel_green`, `dark_aqua`, `butterfly_garden`, `galaxy`) and `system` fallback
   - English & English+Tanglish non-judgmental translations
   - Irregular menstrual cycle estimates (`isIrregular`, shortest/longest range)
   - Grounded deterministic insights & missing-data honesty
   - Backup JSON schema validation, malformed JSON rejection, and duplicate row detection
4. `src/__tests__/databaseInMemory.test.ts`
   - Full `MIGRATIONS` DDL execution on SQLite (`PRAGMA user_version = 1`)
   - Hydration insert & sum aggregation
   - Medicine cascade delete to `medicine_logs`
   - Duplicate date constraint enforcement on `menstrual_daily_logs`

---

## Not Tested Yet (Requires Physical Android Phone)

Because no physical Android phone was attached via USB/ADB during the build session, the following real-device checks remain **Not Tested** until you install `dist/MyAI-release.apk` on your phone:

- Fresh APK installation and launcher icon / splash screen visual verification
- Interactive home-screen widget placement (`MyAI Quick Rhythm`) and tap actions (Water, Medicine, Food, Tasks) + foreground sync
- Android 13+ runtime notification permission prompt (grant & deny flows)
- Exact alarm permission grant/deny behavior and OEM battery optimization effects
- Notification delivery and action buttons (`Taken`, `Snooze`, `Skip`, `+250 ml`, `I'm awake`) after force-stop and device reboot
- Physical device dark/light system theme switching and document picker JSON/CSV export & restore

---

## Known Limitations

1. **Notification Timing on Android**: Android Doze mode, battery optimization, OEM background killers, and denied `SCHEDULE_EXACT_ALARM` access can delay or batch scheduled local notifications.
2. **Phone Alarm Reference**: MyAI stores your manually entered phone alarm reference time and never reads or modifies the Android Clock app.
3. **Nutrition & Cycle Estimates**: Food calories/macros are household estimates; menstrual predictions are personal estimates only and not for clinical diagnosis or contraception.
4. **Google Drive Backup**: Optional Google Drive backup requires configuring `EXPO_PUBLIC_GOOGLE_CLIENT_ID`; without it, MyAI runs 100% offline with local JSON/CSV export and restore.
5. **Architecture Coverage**: Release APK bundles `arm64-v8a` and `armeabi-v7a` ABIs (covers physical Android phones; `x86`/`x86_64` emulator ABIs were excluded to keep APK size and build time practical).
