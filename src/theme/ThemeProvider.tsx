import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { AppTheme, THEMES } from '@/theme/tokens';
import { ThemeId, ThemePreference } from '@/types';

interface ThemeContextValue {
  theme: AppTheme;
  preference: ThemePreference;
  resolvedThemeId: ThemeId;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES.mixed_pastel,
  preference: 'mixed_pastel',
  resolvedThemeId: 'mixed_pastel',
});

export function resolveThemeId(
  preference: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined
): ThemeId {
  if (preference === 'system') {
    return systemScheme === 'dark' ? 'galaxy' : 'mixed_pastel';
  }
  return preference in THEMES ? preference : 'mixed_pastel';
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
      preference,
      resolvedThemeId,
    };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useMyAITheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
