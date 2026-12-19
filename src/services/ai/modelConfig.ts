import * as SecureStore from 'expo-secure-store';

export interface AIModelOption {
  id: string;
  label: string;
  description: string;
  tier: 'fast' | 'balanced' | 'reasoning';
}

export const OPENROUTER_MODELS: AIModelOption[] = [
  {
    id: 'qwen/qwen3.8-flash',
    label: 'Qwen 3.8 Flash (Recommended)',
    description: 'Fast, low-cost, reliable structured extraction & warm chat.',
    tier: 'fast',
  },
  {
    id: 'deepseek/deepseek-v4.1-flash',
    label: 'DeepSeek v4.1 Flash',
    description: 'Ultra-low-cost conversational companion with strong JSON.',
    tier: 'fast',
  },
  {
    id: 'mistralai/mistral-5-flash',
    label: 'Mistral 5 Flash',
    description: 'Balanced instruction following and concise replies.',
    tier: 'balanced',
  },
  {
    id: 'qwen/qwen4-35b-a3b',
    label: 'Qwen 4 35B A3B',
    description: 'Deeper reasoning for multi-step routines and weekly reflections.',
    tier: 'reasoning',
  },
];

export const DEFAULT_OPENROUTER_MODEL = 'qwen/qwen3.8-flash';
export const OPENROUTER_API_BASE = 'https://openrouter.ai/api/v1';

const KEY_STORAGE = 'myai_openrouter_key';
const PROXY_STORAGE = 'myai_ai_proxy_url';

export async function saveOpenRouterKey(key: string): Promise<void> {
  const trimmed = key.trim();
  if (!trimmed) {
    await SecureStore.deleteItemAsync(KEY_STORAGE);
    return;
  }
  await SecureStore.setItemAsync(KEY_STORAGE, trimmed);
}

export async function getOpenRouterKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_STORAGE);
  } catch {
    return null;
  }
}

export async function hasOpenRouterKey(): Promise<boolean> {
  const k = await getOpenRouterKey();
  return Boolean(k && k.trim().length > 0);
}

export async function saveAIProxyUrl(url: string): Promise<void> {
  const trimmed = url.trim();
  if (!trimmed) {
    await SecureStore.deleteItemAsync(PROXY_STORAGE);
    return;
  }
  await SecureStore.setItemAsync(PROXY_STORAGE, trimmed);
}

export async function getAIProxyUrl(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(PROXY_STORAGE);
  } catch {
    return null;
  }
}
