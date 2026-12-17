import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';

import { logNotificationEvent } from '@/database/repositories/notificationRepository';
import { registerForegroundNotificationHandler } from '@/notifications/notificationEngine';
import { useMyAIStore } from '@/store/useMyAIStore';
import { MyAIThemeProvider, useMyAITheme } from '@/theme/ThemeProvider';
import { NotificationChannelKey } from '@/types';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigatorShell() {
  const router = useRouter();
  const segments = useSegments();
  const { theme } = useMyAITheme();

  const isReady = useMyAIStore((s) => s.isReady);
  const initError = useMyAIStore((s) => s.initError);
  const profile = useMyAIStore((s) => s.profile);
  const initializeApp = useMyAIStore((s) => s.initializeApp);
  const refreshAll = useMyAIStore((s) => s.refreshAll);
  const actOnMedicine = useMyAIStore((s) => s.actOnMedicine);
  const logWater = useMyAIStore((s) => s.logWater);
  const respondWakeCheckin = useMyAIStore((s) => s.respondWakeCheckin);
  const logMovementBreak = useMyAIStore((s) => s.logMovementBreak);
  const updateNotifPref = useMyAIStore((s) => s.updateNotifPref);

  useEffect(() => {
    registerForegroundNotificationHandler();
    initializeApp();
  }, [initializeApp]);

  useEffect(() => {
    if (isReady || initError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isReady, initError]);

  // Redirect to onboarding if not completed
  useEffect(() => {
    if (!isReady || !profile) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!profile.onboardingCompleted && !inOnboarding) {
      router.replace('/onboarding');
    } else if (profile.onboardingCompleted && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [isReady, profile, segments, router]);

  // Refresh from SQLite when app returns to foreground (e.g. after widget interactions)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && isReady) {
        refreshAll().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [isReady, refreshAll]);

  // Handle interactive notification action buttons
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const actionId = response.actionIdentifier;
      const data = (response.notification.request.content.data ?? {}) as Record<string, unknown>;
      const channelKey = (data.channelKey as NotificationChannelKey) ?? 'habits';

      await logNotificationEvent({
        notificationId: response.notification.request.identifier,
        channelKey,
        title: response.notification.request.content.title ?? 'MyAI',
        body: response.notification.request.content.body ?? '',
        scheduledFor: new Date().toISOString(),
        status: 'acted',
        actionTaken: actionId,
      }).catch(() => {});

      const medId = typeof data.medicineId === 'number' ? data.medicineId : Number(data.medicineId);
      if (actionId === 'MED_TAKEN' && Number.isFinite(medId)) {
        await actOnMedicine(medId, 'taken');
      } else if (actionId === 'MED_SNOOZE' && Number.isFinite(medId)) {
        await actOnMedicine(medId, 'snoozed');
      } else if (actionId === 'MED_SKIP' && Number.isFinite(medId)) {
        await actOnMedicine(medId, 'skipped');
      } else if (actionId === 'WATER_250') {
        await logWater(250);
      } else if (actionId === 'WATER_QUIET_TODAY') {
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 0, 0);
        await updateNotifPref('hydration', { pauseUntil: endOfDay.toISOString() });
      } else if (actionId === 'WAKE_AWAKE') {
        await respondWakeCheckin('awake');
      } else if (actionId === 'WAKE_SNOOZE') {
        await respondWakeCheckin('snoozed');
      } else if (actionId === 'WAKE_NOT_NOW') {
        await respondWakeCheckin('dismissed');
      } else if (actionId === 'MOVE_DONE') {
        await logMovementBreak('done', 5, 'Short break walk');
      } else if (actionId === 'MOVE_SNOOZE') {
        await logMovementBreak('snoozed', 0);
      } else if (actionId === 'MOVE_SKIP') {
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 0, 0);
        await updateNotifPref('movement', { pauseUntil: endOfDay.toISOString() });
        await logMovementBreak('skipped', 0);
      } else if (actionId === Notifications.DEFAULT_ACTION_IDENTIFIER) {
        if (channelKey === 'medicine') router.push('/modules/medicine');
        else if (channelKey === 'hydration') router.push('/modules/water');
        else if (channelKey === 'wakeup') router.push('/modules/sleep');
        else if (channelKey === 'movement') router.push('/modules/movement');
        else if (channelKey === 'tasks') router.push('/modules/tasks');
        else if (channelKey === 'habits') router.push('/modules/habits');
      }
    });
    return () => sub.remove();
  }, [actOnMedicine, logMovementBreak, logWater, respondWakeCheckin, router, updateNotifPref]);

  if (initError) {
    return (
      <View style={[styles.centerBox, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorTitle, { color: theme.colors.danger }]}>
          Unable to start MyAI storage
        </Text>
        <Text style={[styles.errorSub, { color: theme.colors.textSecondary }]}>
          {initError}
        </Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={[styles.centerBox, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Preparing your rhythm...
        </Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="modules/food" />
        <Stack.Screen name="modules/water" />
        <Stack.Screen name="modules/weight" />
        <Stack.Screen name="modules/medicine" />
        <Stack.Screen name="modules/sleep" />
        <Stack.Screen name="modules/menstrual" />
        <Stack.Screen name="modules/movement" />
        <Stack.Screen name="modules/habits" />
        <Stack.Screen name="modules/tasks" />
        <Stack.Screen name="modules/backup" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const themePreference = useMyAIStore((s) => s.profile?.themePreference ?? 'pastel_green');

  return (
    <MyAIThemeProvider preference={themePreference}>
      <RootNavigatorShell />
    </MyAIThemeProvider>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  errorSub: {
    fontSize: 14,
    textAlign: 'center',
  },
});
