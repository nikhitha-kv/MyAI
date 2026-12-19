# MyAI 2.0 — AI Companion & OpenRouter Configuration

## Architecture Overview

MyAI 2.0 uses a hybrid **local-first + optional OpenRouter AI** architecture:

1. **Offline Deterministic Companion (`src/services/ai/companionEngine.ts`)**
   - Always available with zero network or API key required.
   - Parses natural-language logs for food ("I had two idlis and sambar for breakfast"), water ("I drank a little water"), sleep ("I slept at 12 and woke up at 7"), medicine actions/reminders, menstrual start/end, weight entries, and grounded insights.
   - Never fabricates missing logs or statistics.

2. **Optional Cloud AI via OpenRouter (`src/services/ai/modelConfig.ts`, `prompts.ts`)**
   - Default model: `qwen/qwen3.8-flash` (configurable in **Profile → AI Companion** to `deepseek/deepseek-v4.1-flash`, `mistralai/mistral-5-flash`, or `qwen/qwen4-35b-a3b`).
   - Versioned system prompt (`PROMPT_VERSION = "2.0.0"`) with strict JSON structured extraction and safety guardrails (no diagnoses, no medication dosage advice, no crash-diet/starvation suggestions).
   - Automatic fallback to the deterministic offline engine on timeout (`15s`), rate limit, malformed JSON, or network error.

3. **Validated Tool Execution (`src/services/ai/aiTools.ts`)**
   - The AI never executes raw SQL.
   - Extracted intents map to typed, validated store/repository actions (`executeValidatedAIAction`), with explicit user confirmation cards for ambiguous or consequential writes (food, sleep, weight, cycle, reminders).

## Security Rules

- **Never hardcode API keys** in React Native source, `app.json`, `.env` bundled into the APK, or Git.
- In development/BYOK mode, the user enters their OpenRouter key in **Profile → AI Companion**, where it is stored **only on-device** in `expo-secure-store` (`myai_openrouter_key`).
- For production distribution, configure a **Backend Proxy URL** in **Profile → AI Companion** so the OpenRouter API key lives strictly on the server.
- Only minimal, user-authorized daily context is sent when Cloud AI is enabled; full SQLite history is never uploaded.
