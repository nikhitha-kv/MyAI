# MyAI 2.0 — QA Test Report

**App:** MyAI (`com.myai.companion`)  
**Version:** `2.0.0`  
**Branch:** `feat/myai-2.0`

## Automated Checks

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | Passed (0 errors) | Strict mode |
| ESLint | `npm run lint` (`expo lint`) | Passed (0 errors, 0 warnings) | React Compiler hooks rules verified |
| Unit & Migration Tests | `npm test` (`jest`) | Passed (5 suites, 27/27 tests) | Covers food, hydration, weight, tasks, cycles, AI offline parser, themes, backup, and SQLite scheduling |

## Regression Checklist (1.0 Issues Addressed in 2.0)

1. **Medicine notification appearing after Taken / recreating completed doses**: Fixed via 7-day per-occurrence `dateKey` identifiers (`myai-med-${med.id}-${dayKey}`) and `cancelMedicineDoseNotifications()` on `taken`/`skipped`.
2. **Notification Diagnostics**: Added live diagnostic snapshot inside **Medicine** & **Profile → Notifications** showing permission status, live scheduled triggers, and delivery/action history.
3. **Food logging & Indian food catalog**: Expanded `STARTER_INDIAN_FOODS` with all requested Breakfast, Lunch/Dinner, and Snacks/Drinks items; automatic calorie/macro calculation from stored estimates and `foodEstimator.ts`.
4. **Water logging too restrictive**: Configured tiny-sip presets (`15 ml`, `30 ml`, `50 ml`, `100 ml`, `250 ml`) + custom amount + `AnimatedWaterWave` visual tank + undo/edit/delete.
5. **Menstrual date entry**: Redesigned `src/app/modules/menstrual.tsx` around an interactive monthly calendar with one-tap Start/End Period, visual flow/symptom/mood/pain selectors, and native `DateTimePickerField`.
6. **Manual date/time typing**: Replaced manual text date/time inputs in Profile, Sleep, Medicine, Water, Menstrual, and Tasks with `@react-native-community/datetimepicker`.
7. **Movement reminders**: Strictly bounded to `profile.workStartTime` – `profile.workEndTime` and `profile.workDays`.
8. **AI Companion**: OpenRouter model-provider abstraction (`qwen/qwen3.8-flash` default) with `expo-secure-store` key storage, optional proxy URL, confirmation cards for consequential writes, and deterministic offline fallback.

## Known Android Limitations

- Android Doze mode and OEM battery savers (Xiaomi/MIUI, Samsung, OnePlus, Vivo, Oppo) may delay background notifications when exact-alarm permission is restricted or battery optimization is active.
- Native Kotlin Android widget (`MyAIWidgetProvider`) and real-device reboot behavior require installation on a physical Android phone to verify end-to-end.
