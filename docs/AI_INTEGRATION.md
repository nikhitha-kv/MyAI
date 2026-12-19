# MyAI — AI Integration & Security Documentation

**Version:** 2.0  
**Last Updated:** 2025-01-18  
**AI Provider:** OpenRouter (model-agnostic API aggregator)  
**Default Model:** Google Gemma 3 27B Instruct (free tier)

---

## Overview

MyAI 2.0 introduces conversational AI intelligence powered by OpenRouter. The integration is **optional**, **secure**, and **privacy-first**. All core app functionality works offline without any AI connection.

### Key Features

1. **Full Conversational Chat**: Natural language interaction for logging food, water, medicines, sleep, and asking for insights
2. **AI-Powered Home Greeting**: Personalized, context-aware greeting on the home screen
3. **Intent Extraction**: Structured understanding of user commands with confidence scoring
4. **Confirmation UI**: High-risk actions (food/sleep/weight logging) show confirmation before execution
5. **Offline Fallback**: Deterministic responses when no API key is configured
6. **Secure Key Storage**: API key stored only on device using encrypted `expo-secure-store`

---

## Security Architecture

### API Key Storage

**CRITICAL**: The OpenRouter API key is **NEVER** bundled in the APK, committed to source control, or sent to any server except OpenRouter itself.

#### Storage Method
- **Platform**: `expo-secure-store` with native iOS Keychain / Android Keystore encryption
- **Policy**: `WHEN_UNLOCKED` — key accessible only when device is unlocked
- **Scope**: Device-local only, never synced to cloud
- **Lifetime**: Persists across app restarts until user explicitly disconnects

#### Key Entry Flow
1. User navigates to **Settings → AI Companion**
2. Taps "Connect OpenRouter API Key"
3. Enters key starting with `sk-or-` (validation enforced)
4. Key saved to `expo-secure-store` with encryption
5. AI features immediately available

#### Key Removal Flow
1. User taps "Disconnect & remove key" in AI settings
2. Key deleted from secure storage using `SecureStore.deleteItemAsync()`
3. App reverts to offline mode with deterministic fallbacks
4. No trace of key remains on device

### Network Security

#### Direct API Calls
- All AI requests go directly from the user's device to OpenRouter's API (`https://openrouter.ai/api/v1`)
- No MyAI backend proxy involved (transparent, auditable)
- Standard HTTPS with certificate pinning via React Native's default fetch

#### Request Headers
```typescript
{
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${apiKey}`,  // Retrieved from secure storage at request time
  'HTTP-Referer': 'https://myai.companion',  // OpenRouter analytics
  'X-Title': 'MyAI Companion',
}
```

#### Data Minimization
Only the minimum necessary context is sent to the AI:
- User's display name
- Language preference (en / tanglish)
- Today's water intake total (ml)
- Today's meal count (number only, not full meal details)
- Pending medicines count (number only, not medicine names)
- Last sleep duration (hours, if logged)
- Recent food names (last 3-5 items only, no timestamps or quantities)
- Current weight (kg, if logged)

**What is NEVER sent**:
- Full database contents
- Medicine names (unless user explicitly mentions them in chat)
- Detailed nutrition data
- Menstrual cycle details
- Task/habit completion history
- Location data
- Device identifiers
- Any PII beyond what user voluntarily types in chat

### Production Deployment Recommendation

For a public release, **route all AI calls through your own backend proxy**:

1. **Why**: Prevents API key extraction from APK even with advanced reverse engineering
2. **How**:
   - Deploy a simple Node.js/Python backend that accepts authenticated requests from your app
   - Backend holds the OpenRouter key server-side
   - App sends user messages to your backend, backend forwards to OpenRouter
   - Backend logs usage, enforces rate limits, filters inappropriate requests
3. **Implementation**: Modify `src/services/aiService.ts` to call your proxy endpoint instead of OpenRouter directly

**Current Implementation**: Development/personal-use setup where user brings their own OpenRouter key. Secure for individual use, not recommended for public app store distribution without backend proxy.

---

## AI Service Architecture

### File Structure

```
src/services/aiService.ts       # Core AI integration layer
src/app/(tabs)/chat.tsx          # Full conversational chat screen
src/app/(tabs)/index.tsx         # Home screen with AI greeting
src/app/(tabs)/settings.tsx      # AI settings & key management
```

### Model Configuration

#### Current Model: Google Gemma 3 27B Instruct (Free)
- **Provider**: Google via OpenRouter
- **Model ID**: `google/gemma-3-27b-it:free`
- **Tier**: Free (rate-limited, best-effort)
- **Strengths**: Friendly conversational tone, good structured output support, multilingual
- **Limitations**: Free tier has rate limits (~10 requests/min typical), occasional queue delays

#### Alternative Models (OpenRouter Catalog)

Easily swap by changing `DEFAULT_MODEL` in `aiService.ts`:

```typescript
const DEFAULT_MODEL: AIModelId = 'mistralai/mistral-7b-instruct:free';
```

**Recommended alternatives**:
- `mistralai/mistral-7b-instruct:free` — Fast, concise, good for intent extraction
- `meta-llama/llama-3.1-8b-instruct:free` — Balanced, good reasoning
- `nousresearch/hermes-3-llama-3.1-405b:free` — Powerful but slower, best quality

**Paid tier models** (require credits on OpenRouter):
- `anthropic/claude-3.5-sonnet` — Excellent safety, nuanced responses
- `openai/gpt-4o` — Strong reasoning, broad knowledge
- `google/gemini-2.0-flash-thinking-exp:free` — Experimental, good for complex queries

### System Prompt (Versioned)

The AI's personality and rules are defined in `SYSTEM_PROMPT_V3`:

**Core Instructions**:
1. Warm, friendly, non-judgmental companion
2. Never diagnose, prescribe medicine, or comment on medication dosage
3. Never suggest skipping meals or crash diets
4. Never fabricate data — only reference what is in context
5. Be encouraging and respectful of personal food choices
6. Keep responses concise (2-4 sentences unless detail is asked)
7. Extract action intents in JSON tool call when detected

**Localization**:
- English mode: Simple, friendly English
- Tanglish mode: Friendly English with natural Tamil words (not forced)

### Intent Extraction

The AI analyzes user messages to detect actionable intents:

#### Supported Intents
- `log_food`: "I had two idlis for breakfast"
- `log_water`: "Just drank 250ml water"
- `log_medicine`: "Took my medicine" / "Skipped my tablet"
- `log_sleep`: "Slept at 11pm and woke at 7am"
- `log_weight`: "My weight is 68kg today"
- `log_period`: "Started my period today"
- `set_reminder`: "Remind me to take medicine at 9pm"
- `ask_insight`: "How am I doing this week?"
- `general_chat`: "How are you?" / "Thank you!"

#### Confidence Levels
- `high`: Clear, unambiguous command → Immediate execution or confirmation
- `medium`: Likely intent but needs confirmation → Show confirmation UI
- `low`: Unclear or general chat → Conversational response only

#### Confirmation Flow

**High-risk actions** (food, sleep, weight, cycle logging) show confirmation UI:
```
User: "I had dosa and sambar for breakfast"
AI extracts: { intent: "log_food", confidence: "high", data: { foods: [...] } }
Chat shows: 
  "I understood you had dosa and sambar for breakfast. 
   Ready to log it?"
  [Yes, log it ✅] [No, cancel]
```

**Low-risk actions** (water, medicine status) execute immediately:
```
User: "Just drank water"
AI extracts: { intent: "log_water", confidence: "high", data: { amountMl: 250 } }
Chat shows:
  "✅ Logged 250 ml of water! Total today: 1500 ml"
```

### Offline Fallback

When no API key is configured or OpenRouter is unreachable:

1. **Home Greeting**: Falls back to deterministic time-of-day greeting
2. **Chat**: Uses rule-based pattern matching for common phrases
3. **Intent Extraction**: Returns `general_chat` with encouraging offline message

**Offline fallback examples**:
- "water" / "thanni" → "Got it! I'll log your water. Keep it up — steady sips make a big difference 💧"
- "medicine" / "marundhu" → "Noted! I've recorded your medicine. Good job staying on track 💊"
- "idli" / "dosa" / "breakfast" → "Sounds delicious! Let me add that to your food log 🍽️"

---

## Usage Examples

### Conversational Food Logging

**User**: "I had two idlis and sambar for breakfast"

**AI Flow**:
1. Intent extraction → `log_food` with `confidence: high`
2. Structured data: `{ foods: [{ name: "idli", quantity: 2, mealType: "breakfast" }] }`
3. Confirmation UI shown
4. On confirm → Looks up "Idli" in food library, logs 2 pieces with nutrition auto-calculated
5. Response: "✅ Logged 2 idlis! Tap the food tab to see details or edit."

### Natural Language Water Logging

**User**: "Just had a glass of water"

**AI Flow**:
1. Intent extraction → `log_water` with `confidence: high`
2. Structured data: `{ amountMl: 250 }`
3. Immediate execution (low-risk action)
4. Response: "✅ Logged 250 ml of water! Total today: 1750 ml"

### Medicine Status Update

**User**: "Took my morning tablet"

**AI Flow**:
1. Intent extraction → `log_medicine` with `confidence: high`, `data: { action: "taken" }`
2. Immediate execution → Marks oldest pending medicine as taken, cancels its notification
3. Response: "✅ Medicine marked as taken!"

### Casual Conversation

**User**: "Thank you! You're helpful."

**AI Flow**:
1. Intent extraction → `general_chat`
2. Conversational response (no action taken)
3. Response: "I'm here for you! Let me know if you need anything else today 🦋"

---

## Rate Limiting & Error Handling

### OpenRouter Rate Limits (Free Tier)

- **Typical**: ~10 requests/minute per IP
- **Burst**: Up to 20 requests in 10 seconds, then throttled
- **Queue**: Requests may be queued during high demand

### Error Handling in aiService.ts

#### Timeout Protection
- Request timeout: 15 seconds
- Aborts request if no response within timeout
- Fallback: Returns offline deterministic response

#### Rate Limit Handling
- HTTP 429 detected → Wait 2 seconds, retry once
- Max retries: 1 (prevents infinite loops)
- Fallback: Returns offline response after retry exhaustion

#### Malformed Response Handling
- JSON parse failure → Catches error, returns `general_chat` intent
- Missing required fields → Validation fails gracefully, returns safe default
- Empty content → Treats as network error, shows retry option

#### Network Errors
- Fetch failure (no internet) → Caught, returns `isOffline: true`
- DNS failure → Same as network error
- SSL certificate error → Blocked by React Native, logged as error

---

## Privacy & Compliance

### Data Collection

**What MyAI collects for AI features**:
- User-entered chat messages (stored in-memory, not persisted to database)
- Last 10 turns of conversation history (in-memory only, never uploaded beyond those 10 turns)
- Minimal aggregated context (water ml, meal count, sleep hours)

**What MyAI does NOT collect**:
- Full meal details (only names, not quantities/times/calories unless user mentions them)
- Medicine names (only counts, unless user mentions them in chat)
- Menstrual cycle data (never sent to AI)
- Task/habit details (never sent to AI)
- Location, device ID, contacts, photos, or any other device data

### OpenRouter Privacy

OpenRouter's privacy policy (as of 2025-01):
- Logs anonymized API requests for abuse prevention
- Does not train models on user data without explicit opt-in
- Does not share data with third parties
- GDPR/CCPA compliant

**User Control**:
- Users can disconnect AI anytime (Settings → AI Companion → Disconnect)
- Offline mode always available as fallback
- No account required, no email, no tracking

---

## Troubleshooting

### "AI is offline" / No responses

**Cause**: No API key configured or key is invalid  
**Fix**: Settings → AI Companion → Connect OpenRouter API Key → Enter valid `sk-or-...` key

### "Timeout" / Slow responses

**Cause**: OpenRouter free tier queue delay or network latency  
**Fix**: 
- Wait 10-15 seconds and try again
- Check internet connection
- Consider upgrading to OpenRouter paid tier for faster responses

### "Invalid Key" error

**Cause**: API key doesn't start with `sk-or-` or is revoked  
**Fix**: 
- Verify key format (must be `sk-or-v1-...`)
- Generate new key at openrouter.ai
- Check OpenRouter dashboard for key status

### Intent extraction failures

**Cause**: Ambiguous phrasing, uncommon food names, or free tier model limitations  
**Fix**:
- Rephrase more clearly: "I had dosa" instead of "Had something for breakfast"
- Use direct commands: "Log 250ml water" instead of "I think I drank some water earlier"
- Fallback: Tap the specific tracker manually (Food, Water, Medicine tabs)

### App works offline but no AI

**Expected behavior**: All core features work without AI
- Home screen shows deterministic greeting
- Chat shows offline mode banner
- Food/water/medicine logging works via tracker screens
- Insights use deterministic rules

---

## Future Enhancements

### Planned for v2.1+
- Voice input support (use Android speech-to-text, send transcript to AI)
- Conversation memory persistence (store last N conversations in SQLite)
- Multi-turn context improvements (remember previous day's conversations)
- Food photo recognition (via OpenRouter vision models)
- Weekly AI summary reports ("Here's how your week went...")

### Consideration for v3.0+
- Backend proxy for production (secure API key server-side)
- Fine-tuned model for Indian food/wellness domain
- Offline LLM support (on-device model for basic intents)
- Multi-language expansion (Tamil, Hindi, Telugu full support)

---

## Developer Notes

### Adding New Intents

1. **Define in `aiService.ts`**:
   ```typescript
   export interface ExtractedIntent {
     intent: ... | 'new_intent_name';
     // ...
   }
   ```

2. **Update system prompt** to teach AI about new intent

3. **Add handler in `chat.tsx`**:
   ```typescript
   case 'new_intent_name': {
     // Extract data, validate, execute action
     return 'Success message';
   }
   ```

4. **Test with various phrasings** to ensure robust extraction

### Changing Models

Edit `DEFAULT_MODEL` in `aiService.ts`:
```typescript
const DEFAULT_MODEL: AIModelId = 'your-chosen-model-id';
```

Verify structured output support — some models don't support `response_format: { type: 'json_object' }`.

### Updating System Prompt

Increment version number and create new constant:
```typescript
const SYSTEM_PROMPT_V4 = (ctx: PersonalContext): string => `...`;
```

Update call sites to use new version. Keep old versions commented for rollback.

---

## Support & Contact

- **OpenRouter Docs**: https://openrouter.ai/docs
- **Model Catalog**: https://openrouter.ai/models
- **MyAI Repository**: https://github.com/nikhitha-kv/MyAI
- **Issue Reporting**: GitHub Issues for MyAI repository
