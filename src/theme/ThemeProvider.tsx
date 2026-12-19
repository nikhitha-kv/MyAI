import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { AppTheme, normalizeThemeId, THEMES } from '@/theme/tokens';
import { ThemeId, ThemePreference } from '@/types';

interface ThemeContextValue {
  theme: AppTheme;
  preference: ThemePreference;
  resolvedThemeId: ThemeId;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES.pastel_dream,
  preference: 'pastel_dream',
  resolvedThemeId: 'pastel_dream',
});

export function resolveThemeId(
  preference: ThemePreference | string | null | undefined,
  systemScheme: 'light' | 'dark' | null | undefined
): ThemeId {
  const normalized = normalizeThemeId(preference);
  if (normalized === 'system') {
    return systemScheme === 'dark' ? 'galaxy' : 'pastel_dream';
  }
  return normalized in THEMES ? (normalized as ThemeId) : 'pastel_dream';
}

export function MyAIThemeProvider({
  preference,
  children,
}: {
  preference: ThemePreference;
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const value = useMemo<ThemeContextValue>(() => {
    const resolvedThemeId = resolveThemeId(preference, systemScheme);
    return {
      theme: THEMES[resolvedThemeId],
      preference: normalizeThemeId(preference),
      resolvedThemeId,
    };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useMyAITheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
