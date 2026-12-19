# MyAI — Project Status

**App Name:** MyAI  
**Tagline:** Your Life. Your Rhythm. Your Growth.  
**Package ID:** `com.myai.companion`  
**Branch:** `feat/myai-2.0`  
**Last Updated:** 2026-12-19

## Completed Modules (MyAI 2.0)

- **Visual Identity & 4 Themes**: `Pastel Dream`, `Dark Aqua`, `Butterfly Garden`, `Galaxy` + `System Default`, persisted in SQLite (`user_profile`) with graceful migration from 1.0 theme IDs (`mixed_pastel`, `lavender_peach`, `pastel_green`).
- **Animated Butterfly Companion**: 8 animation states (`idle`, `thinking`, `talking`, `happy`, `encouraging`, `reminding`, `sleeping`, `celebrating`) in `src/components/brand/ButterflyCompanion.tsx`, respecting `reducedMotion`.
- **AI-First Home & Minimal 4-Tab Navigation**: `Home`, `Chat`, `My Day`, `Profile` (`src/app/(tabs)/_layout.tsx`) with contextual greeting, quick replies, daily rhythm summary, and contextual quick actions.
- **Full Conversational AI & OpenRouter Integration**:
  - Persistent SQLite chat history (`ai_conversations`, `ai_messages`, `ai_memory` via v2 migration).
  - Model-provider abstraction (`src/services/ai/modelConfig.ts`, `prompts.ts`, `companionEngine.ts`, `aiTools.ts`) supporting `qwen/qwen3.8-flash`, `deepseek/deepseek-v4.1-flash`, `mistralai/mistral-5-flash`, `qwen/qwen4-35b-a3b`.
  - Device-only `expo-secure-store` key storage + optional proxy URL (no hardcoded secrets in source or APK) + deterministic offline fallback.
- **Indian Food-First Tracker**: Expanded `STARTER_INDIAN_FOODS` with Breakfast, Lunch/Dinner, and Snacks/Drinks items + auto-calculated estimated nutrition (`foodEstimator.ts`).
- **Hydration Tracker**: Tiny-sip presets (`15 ml`, `30 ml`, `50 ml`, `100 ml`, `250 ml`), `AnimatedWaterWave`, undo/edit/delete, and automatic reminder pause at target.
- **Reliable Medicine & Notification Engine**:
  - 7-day per-occurrence `dateKey` medicine scheduling (`myai-med-${med.id}-${dayKey}`), explicit cancellation on `taken`/`skipped`, `missed` status rollover, and live Notification Diagnostics in **Medicine** & **Profile**.
  - Movement reminders bounded strictly to `profile.workStartTime` – `profile.workEndTime` and `profile.workDays`.
- **Redesigned Cycle & Date/Time Pickers**: Interactive monthly calendar in `src/app/modules/menstrual.tsx` + native `DateTimePickerField` (`@react-native-community/datetimepicker`) across Profile, Sleep, Medicine, Water, Menstrual, and Tasks.
- **Native Android Widget**: Preserved Kotlin `MyAIWidgetProvider`, `MyAIQuickActionActivity`, and `MyAIWidgetDbHelper` sharing `files/SQLite/myai.db`.

## Verification & Build Status

- `npm run typecheck` (`tsc --noEmit`): **Passed (0 errors)**
- `npm run lint` (`expo lint`): **Passed (0 errors, 0 warnings)**
- `npm test` (`jest`): **Passed (5/5 suites, 27/27 tests)**
- `npx expo-doctor`: **Passed (20/20 checks)**
- Debug APK: `dist/MyAI-debug.apk` (141.5 MB)
- Signed Release APK: `dist/MyAI-release.apk` (65.2 MB, V2 signed & verified via `apksigner`)

## Known Limitations

- Real-device physical Android testing (reboot rescheduling, OEM battery optimization, home-screen widget pinning) was not executed in this environment.
- Cloud AI requires either a user-entered OpenRouter key in **Profile → AI Companion** or a backend proxy URL; offline mode works out of the box.
