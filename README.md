# MyAI — Your Life. Your Rhythm. Your Growth.

MyAI is a private, offline-first personal wellness and lifestyle Android companion built with **React Native**, **TypeScript**, **Expo (SDK 58)**, **Expo SQLite + Drizzle ORM**, and **native Kotlin Android integrations**.

It helps you gently track daily food, hydration, weight milestones, medicine schedules, wake-up check-ins, sleep, menstrual & PCOS patterns, workday movement breaks, habits, and tasks — without guilt, streaks that punish missed days, advertisements, or mandatory cloud accounts.

---

## Key Features

- **4 Complete Themes** (`System Default`, `Pastel Green`, `Dark Aqua Green`, `Butterfly Garden`, `Galaxy`) with live previews and theme-consistent SVG charts.
- **English + Tanglish & English Modes** with Tamil-ready localization architecture (`src/localization/`).
- **Food & Calorie Tracker**: Starter Indian food library (Idli, Dosa, Masala Dosa, Chapathi, Poori, Sambar, Rasam, Rice varieties, Fish curry, Chicken, Biryani, Snacks, etc.), favorites, recents, Repeat Previous Meal, portion presets, custom foods, homemade vs outside labels, and transparent nutrition estimates.
- **Weight Journey**: Starting baseline (106 kg), milestones (80 kg, 65 kg), maintenance mode, editable milestones, weekly/monthly trends, optional measurements, and trend charts without judgment.
- **Hydration Tracker**: One-tap `+150 ml`, `+250 ml`, `+500 ml`, custom amount, undo, edit/delete, user-defined daily goal, quiet hours, and automatic reminder pause once goal is reached.
- **Medicine Reminders**: Customizable schedule slots (including separate afternoon follow-ups), before/after food labels, Taken / Snooze / Skip actions, privacy-aware lock-screen mode, and full history. Never auto-marks medicine as taken.
- **Wake-up Check-in & Sleep Tracker**: Uses your manually configured Android Clock alarm time as a reference (never creates or alters your phone's Clock alarm) for gentle morning check-ins + manual sleep duration & quality tracking.
- **Menstrual Cycle & Personal PCOS Journal**: Irregular-cycle-friendly logging, flow, pain, mood, symptoms, and rough cycle window estimates (explicitly non-diagnostic and private).
- **Movement & Sedentary Breaks**: Workday interval reminders with Focus/Meeting pause, Done / Snooze / Skip actions, and weekly consistency charts.
- **Habits & Task Management**: Daily/weekly habits without punishing streaks, plus full task views (Today, Upcoming, Overdue, Completed) with categories, priorities, and recurrence.
- **Offline Personal Insights & Butterfly Companion**: Rule-based deterministic insights and on-demand Q&A grounded strictly in local SQLite data, paired with a gentle animated butterfly companion.
- **Native Android Home-Screen Widget**: Kotlin `AppWidgetProvider` (`MyAI Quick Rhythm`) + compact native quick-action overlay sharing the exact same `myai.db` SQLite database.
- **Backup, Restore & Export**: Account-free JSON backup/restore (with schema validation, duplicate detection, and preview) and CSV record export, plus an optional future-ready Google Drive `appDataFolder` configuration slot.

---

## Setup & Local Development

### Prerequisites
- Node.js 20+ (tested on Node v24.15.0)
- npm 10+
- Android SDK (API 33–36) & JDK 17/21 for local native Android builds

### Installation
```bash
npm install
cp .env.example .env
```

### Verification Commands
```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Jest unit & SQLite migration tests
```

### Running on Android (Development Build)
Because MyAI includes native Kotlin modules (`AppWidgetProvider`, `MyAIQuickActionActivity`, `MyAINativeModule`, `MyAIBootReceiver`), use a Development Build rather than Expo Go:
```bash
npx expo prebuild --platform android
npx expo run:android
```

See [docs/BUILD_AND_SIGNING.md](docs/BUILD_AND_SIGNING.md) for signed Release APK build instructions.
