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
  const language = useMyAIStore((s) => s.profile?.language ?? 'en');
  const t = getTranslations(language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.tabActive,
        tabBarInactiveTintColor: c.tabInactive,
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Platform.OS === 'android' ? 12 : 20,
          backgroundColor: c.tabBar,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 28,
          height: 66,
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
        name="chat"
        options={{
          title: t.tabs.chat,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubble-ellipses" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="myday"
        options={{
          title: t.tabs.myday,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.tabs.profile,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle" size={size} color={String(color)} />
          ),
        }}
      />

      {/* Hidden legacy/secondary routes preserved for deep links */}
      <Tabs.Screen name="track" options={{ href: null }} />
      <Tabs.Screen name="insights" options={{ href: null }} />
      <Tabs.Screen name="calendar" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
