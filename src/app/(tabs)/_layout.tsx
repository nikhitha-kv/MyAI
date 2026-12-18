import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { getTranslations } from '@/localization/translations';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';

export default function TabsLayout() {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const language = useMyAIStore((s) => s.profile?.language ?? 'tanglish');
  const t = getTranslations(language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.tabActive,
        tabBarInactiveTintColor: c.tabInactive,
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: Platform.OS === 'android' ? 12 : 20,
          backgroundColor: c.tabBar,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 26,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
          shadowColor: c.shadow,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 1,
          shadowRadius: 16,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '800',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.home,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: t.tabs.track,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="apps" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: t.tabs.insights,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t.tabs.calendar,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.tabs.settings,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings" size={size} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
