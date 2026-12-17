# MyAI Architecture

## Directory Layout

```text
src/
  app/                 # Expo Router file-based screens & navigators
    (tabs)/            # Home, Track, Insights, Calendar, Settings tabs
    modules/           # Dedicated feature screens (food, water, weight, medicine, sleep, menstrual, movement, habits, tasks, backup)
    onboarding.tsx     # Skippable 3-step setup flow
  components/
    brand/             # Original SVG MyAILogo variants & animated ButterflyCompanion
    charts/            # Theme-aware SVG ProgressRing, SimpleBarChart, TrendLineChart
    ui/                # Centralized design-token primitives & ModuleHeader
  constants/           # Defaults, starter Indian foods, notification defaults
  database/            # Expo SQLite client, Drizzle schema, versioned migrations & domain repositories
  features/
    backup/            # JSON/CSV export, validation, restore preview & optional Drive adapter
    insights/          # Deterministic offline rule-based insights & SQLite-grounded Q&A engine
  localization/        # English & English+Tanglish dictionaries (Tamil-ready)
  native/              # JS bridge for MyAINativeModule (widget refresh, exact alarms, battery settings, app shortcuts)
  notifications/       # Expo Notifications channels, categories, interactive actions & scheduler
  store/               # Zustand global state store hydrated from SQLite
  theme/               # 4 complete color palettes & ThemeProvider
  types/               # Strict TypeScript domain models
  utils/               # Pure date, nutrition scaling, weight trend, recurrence & rhythm calculations
plugins/
  withMyAINativeAndroid.js   # Expo Config Plugin injecting Kotlin sources, XML layouts, Manifest receivers & release signing
  android/                   # Native Kotlin widget, quick-action overlay, native bridge & boot receiver
```

## Architectural Principles

1. **Single Source of Truth (`myai.db`)**: Both React Native (via `expo-sqlite` + `drizzle-orm`) and the native Kotlin Android widget (via `MyAIWidgetDbHelper`) read and write the exact same `files/SQLite/myai.db` database configured with `PRAGMA journal_mode = WAL` and `PRAGMA busy_timeout = 5000`.
2. **Foreground Resync**: When the app returns to the foreground (`AppState === 'active'`), `useMyAIStore.refreshAll()` reloads from SQLite so actions performed directly in the Android home-screen widget appear immediately.
3. **Centralized Theme Tokens**: No screen hardcodes brand or surface colors independently; every UI card, badge, and SVG chart reads from `useMyAITheme()`.
4. **Offline-First Intelligence**: `src/features/insights/insightEngine.ts` computes observations and answers user questions strictly from SQLite records without external network calls or paid LLM APIs.
