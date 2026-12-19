import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { MyAILogo } from '@/components/brand/MyAILogo';
import {
  Card,
  Chip,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import { getDatabaseStorageStats } from '@/database/client';
import { nativeAndroidBridge } from '@/native/widgetBridge';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendTestNotification,
} from '@/notifications/notificationEngine';
import {
  hasOpenRouterKey,
  saveOpenRouterKey,
} from '@/services/ai/modelConfig';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme, resolveThemeId } from '@/theme/ThemeProvider';
import { THEMES } from '@/theme/tokens';
import { NotificationChannelKey, ThemePreference } from '@/types';

const THEME_PREVIEWS: { id: ThemePreference; title: string }[] = [
  { id: 'pastel_dream', title: 'Pastel Dream' },
  { id: 'butterfly_garden', title: 'Butterfly Garden' },
  { id: 'dark_aqua', title: 'Dark Aqua' },
  { id: 'galaxy', title: 'Galaxy' },
  { id: 'system', title: 'System Default' },
];

const CHANNEL_LABELS: Record<NotificationChannelKey, string> = {
  medicine: 'Medicine Reminders',
  hydration: 'Hydration Reminders',
  wakeup: 'Wake-up Check-ins',
  movement: 'Movement Breaks',
  habits: 'Habit Nudges',
  tasks: 'Task Reminders',
  evening: 'Evening Reflection',
};

// ─── AI Companion Settings sub-component ─────────────────────────────────────

function AICompanionSettings({ onStatusChange }: { onStatusChange: (msg: string) => void }) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const [connected, setConnected] = useState(false);
  const [pendingKey, setPendingKey] = useState('');
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    hasOpenRouterKey().then(setConnected).catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!pendingKey.trim().startsWith('sk-or-')) {
      onStatusChange('Invalid key — OpenRouter keys start with sk-or-');
      return;
    }
    await saveOpenRouterKey(pendingKey.trim());
    setConnected(true);
    setShowInput(false);
    setPendingKey('');
    onStatusChange('AI connected. Key stored securely on this device only.');
  };

  const handleDisconnect = async () => {
    await saveOpenRouterKey('');
    setConnected(false);
    onStatusChange('AI disconnected. All features remain available offline.');
  };

  return (
    <Card>
      <SectionTitle
        title="AI Companion"
        subtitle="Optional OpenRouter connection for smarter responses"
      />
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{
            width: 10, height: 10, borderRadius: 5,
            backgroundColor: connected ? c.success : c.textMuted,
          }} />
          <Text style={{ flex: 1, fontSize: 14, color: c.text }}>
            {connected ? 'AI is connected via OpenRouter' : 'Offline mode — deterministic insights only'}
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: c.textSecondary, lineHeight: 17 }}>
          Your key is stored only on this device using encrypted secure storage. It is never bundled in the app or sent anywhere except directly to OpenRouter when you chat.
        </Text>
        {!connected && (
          <Pressable
            onPress={() => setShowInput(!showInput)}
            style={{ padding: 12, backgroundColor: c.primarySoft, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: c.primary }}>
              {showInput ? 'Cancel' : 'Connect OpenRouter API Key'}
            </Text>
          </Pressable>
        )}
        {showInput && !connected && (
          <View style={{ gap: 8 }}>
            <ThemedInput
              label="OpenRouter API Key"
              hint="Starts with sk-or-"
              value={pendingKey}
              onChangeText={setPendingKey}
              secureTextEntry
            />
            <PrimaryButton label="Save Key & Connect" onPress={handleSave} />
          </View>
        )}
        {connected && (
          <Pressable
            onPress={handleDisconnect}
            style={{ padding: 10, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 13, color: c.danger }}>Disconnect & remove key</Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const wakeConfig = useMyAIStore((s) => s.wakeConfig);
  const notificationPrefs = useMyAIStore((s) => s.notificationPrefs);
  const notificationHistory = useMyAIStore((s) => s.notificationHistory);
  const updateProfile = useMyAIStore((s) => s.updateProfile);
  const saveWakeConfig = useMyAIStore((s) => s.saveWakeConfig);
  const updateNotifPref = useMyAIStore((s) => s.updateNotifPref);
  const syncSchedules = useMyAIStore((s) => s.syncSchedules);
  const resetAllData = useMyAIStore((s) => s.resetAllData);

  const [displayName, setDisplayName] = useState(profile?.displayName ?? 'Friend');
  const [heightCm, setHeightCm] = useState(String(profile?.heightCm ?? 164));
  const [hydrationMl, setHydrationMl] = useState(String(profile?.hydrationTargetMl ?? 2500));
  const [workStart, setWorkStart] = useState(profile?.workStartTime ?? '09:30');
  const [workEnd, setWorkEnd] = useState(profile?.workEndTime ?? '18:30');
  const [alarmRef, setAlarmRef] = useState(wakeConfig?.alarmTime ?? '07:30');
  const [notifPermGranted, setNotifPermGranted] = useState<boolean>(false);
  const [exactAlarmAllowed, setExactAlarmAllowed] = useState<boolean>(true);
  const [batteryIgnored, setBatteryIgnored] = useState<boolean>(false);
  const [storageSummary, setStorageSummary] = useState<{
    totalRecords: number;
    estimatedSizeBytes: number;
  } | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const refreshDiagnostics = useCallback(async () => {
    const [perm, exact, battery, stats] = await Promise.all([
      getNotificationPermissionStatus(),
      nativeAndroidBridge.canScheduleExactAlarms(),
      nativeAndroidBridge.isIgnoringBatteryOptimizations(),
      getDatabaseStorageStats(),
    ]);
    setNotifPermGranted(perm.granted);
    setExactAlarmAllowed(exact);
    setBatteryIgnored(battery);
    setStorageSummary({
      totalRecords: stats.totalRecords,
      estimatedSizeBytes: stats.estimatedSizeBytes,
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshDiagnostics().catch(() => {});
    }, [refreshDiagnostics])
  );

  if (!profile) return null;

  const handleSaveProfileBasics = async () => {
    await updateProfile({
      displayName: displayName.trim() || 'Friend',
      heightCm: Number.parseFloat(heightCm) || 164,
      hydrationTargetMl: Number.parseInt(hydrationMl, 10) || 2500,
      workStartTime: workStart,
      workEndTime: workEnd,
    });
    await saveWakeConfig({ alarmTime: alarmRef });
    setStatusFeedback('Profile, hydration target & schedule saved.');
  };

  const handleRequestNotifications = async () => {
    const ok = await requestNotificationPermission();
    setNotifPermGranted(ok);
    if (ok) {
      const res = await syncSchedules();
      setStatusFeedback(`Notification permission active (${res.scheduledCount} schedules synced).`);
    } else {
      setStatusFeedback('Notification permission denied — enable it in Android app settings.');
    }
  };

  const handleClearAllConfirm = () => {
    Alert.alert(
      'Delete All MyAI Data?',
      'This removes all meals, water logs, weight entries, medicines, sleep, cycle logs, habits, tasks, and preferences from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            await resetAllData();
            router.replace('/onboarding');
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <SectionTitle title="Settings" subtitle="Personalize MyAI, themes, reminders & privacy" />

      {statusFeedback ? (
        <View style={[styles.banner, { backgroundColor: c.primarySoft, borderColor: c.primary }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>{statusFeedback}</Text>
        </View>
      ) : null}

      {/* 1. Personal Profile, Hydration Target, Work & Wake Schedule */}
      <Card>
        <SectionTitle
          title="Profile, Hydration & Schedule"
          subtitle="All targets are personal & editable anytime"
        />
        <View style={styles.formGap}>
          <ThemedInput label="Display Name" value={displayName} onChangeText={setDisplayName} />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <ThemedInput
                label="Height (cm)"
                keyboardType="numeric"
                value={heightCm}
                onChangeText={setHeightCm}
              />
            </View>
            <View style={styles.col}>
              <ThemedInput
                label="Water Target (ml)"
                keyboardType="numeric"
                value={hydrationMl}
                onChangeText={setHydrationMl}
              />
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <ThemedInput label="Work Start" value={workStart} onChangeText={setWorkStart} />
            </View>
            <View style={styles.col}>
              <ThemedInput label="Work End" value={workEnd} onChangeText={setWorkEnd} />
            </View>
          </View>
          <ThemedInput
            label="Phone Alarm Reference (HH:mm)"
            hint="Matches your Android Clock alarm so MyAI checks in gently after."
            value={alarmRef}
            onChangeText={setAlarmRef}
          />
          <PrimaryButton label="Save Profile & Schedule" onPress={handleSaveProfileBasics} />
        </View>
      </Card>

      {/* 2. Theme Switcher with Live Preview */}
      <Card>
        <SectionTitle title="Visual Theme" subtitle="Consistent across every screen & chart" />
        <View style={styles.themeGrid}>
          {THEME_PREVIEWS.map((opt) => {
            const palette = THEMES[resolveThemeId(opt.id, 'light')].colors;
            const selected = profile.themePreference === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => updateProfile({ themePreference: opt.id })}
                style={[
                  styles.themeTile,
                  {
                    backgroundColor: palette.surface,
                    borderColor: selected ? c.primary : palette.border,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
              >
                <View style={styles.dotPair}>
                  <View style={[styles.swatch, { backgroundColor: palette.primary }]} />
                  <View style={[styles.swatch, { backgroundColor: palette.secondary }]} />
                  <View style={[styles.swatch, { backgroundColor: palette.accent }]} />
                </View>
                <Text style={[styles.themeTitle, { color: palette.text }]}>{opt.title}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* 3. Language */}
      <Card>
        <SectionTitle title="Language & Companion Style" subtitle="Tamil-ready localization" />
        <View style={styles.chipRow}>
          <Chip
            label="English + Tanglish"
            selected={profile.language === 'tanglish'}
            onPress={() => updateProfile({ language: 'tanglish' })}
          />
          <Chip
            label="English Only"
            selected={profile.language === 'en'}
            onPress={() => updateProfile({ language: 'en' })}
          />
        </View>
      </Card>

      {/* 4. AI Companion Settings */}
      <AICompanionSettings onStatusChange={setStatusFeedback} />

      {/* 5. Quick Module Preferences */}
      <Card>
        <SectionTitle title="Module Shortcuts" subtitle="Configure specialized schedules & goals" />
        <View style={styles.shortcutList}>
          {[
            { label: 'Food Preferences & Starter Library', route: '/modules/food' },
            { label: 'Weight Goals & Milestones', route: '/modules/weight' },
            { label: 'Medicine Schedules', route: '/modules/medicine' },
            { label: 'Wake-up Check-in & Sleep', route: '/modules/sleep' },
            { label: 'Habit Preferences', route: '/modules/habits' },
            { label: 'Menstrual & PCOS Journal', route: '/modules/menstrual' },
          ].map((item) => (
            <Pressable
              key={item.route}
              onPress={() => router.push(item.route as never)}
              style={[styles.navRow, { backgroundColor: c.backgroundSecondary }]}
            >
              <Text style={[styles.navRowText, { color: c.text }]}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
            </Pressable>
          ))}
        </View>
      </Card>

      {/* 5. Notifications & Android Permissions */}
      <Card>
        <SectionTitle
          title="Notifications & Android Delivery"
          subtitle="Separate channels, quiet hours & permission checks"
        />
        <View style={styles.diagBox}>
          <Text style={[styles.diagLine, { color: c.text }]}>
            Notifications Permission: {notifPermGranted ? 'Granted' : 'Not granted'}
          </Text>
          <Text style={[styles.diagLine, { color: c.text }]}>
            Exact Alarm Access: {exactAlarmAllowed ? 'Allowed' : 'Restricted (best-effort only)'}
          </Text>
          <Text style={[styles.diagLine, { color: c.text }]}>
            Battery Optimization Exempt: {batteryIgnored ? 'Yes' : 'Standard OS optimization'}
          </Text>
          <Text style={[styles.diagHint, { color: c.textSecondary }]}>
            Exact alarms help medicine and wake-up check-ins fire on time. Android battery policy and OEM restrictions can still delay delivery.
          </Text>
        </View>

        <View style={styles.actionRow}>
          <PrimaryButton
            label="Grant / Sync"
            compact
            onPress={handleRequestNotifications}
            style={styles.flexOne}
          />
          <PrimaryButton
            label="Test Alert"
            compact
            variant="secondary"
            onPress={() => sendTestNotification()}
            style={styles.flexOne}
          />
        </View>
        <View style={styles.actionRow}>
          <PrimaryButton
            label="Exact Alarm Settings"
            compact
            variant="ghost"
            onPress={() => nativeAndroidBridge.openExactAlarmSettings()}
            style={styles.flexOne}
          />
          <PrimaryButton
            label="Battery Settings"
            compact
            variant="ghost"
            onPress={() => nativeAndroidBridge.openBatteryOptimizationSettings()}
            style={styles.flexOne}
          />
        </View>

        <View style={styles.channelList}>
          {notificationPrefs.map((pref) => (
            <View key={pref.channelKey} style={styles.toggleRow}>
              <View style={styles.toggleTextCol}>
                <Text style={[styles.toggleLabel, { color: c.text }]}>
                  {CHANNEL_LABELS[pref.channelKey]}
                </Text>
                <Text style={[styles.toggleSub, { color: c.textSecondary }]}>
                  {pref.startTime}–{pref.endTime} • Quiet {pref.quietStart}–{pref.quietEnd}
                </Text>
              </View>
              <Switch
                value={pref.enabled}
                onValueChange={(val) => updateNotifPref(pref.channelKey, { enabled: val })}
              />
            </View>
          ))}
        </View>

        {notificationHistory.length > 0 && (
          <Text style={[styles.historyMini, { color: c.textMuted }]}>
            Recent notification log count: {notificationHistory.length} events recorded locally.
          </Text>
        )}
      </Card>

      {/* 6. Privacy & Companion Toggles */}
      <Card>
        <SectionTitle title="Privacy & Companion" subtitle="No ads, no telemetry, offline-first" />
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={[styles.toggleLabel, { color: c.text }]}>
              Hide Sensitive Details on Lockscreen & Widget
            </Text>
            <Text style={[styles.toggleSub, { color: c.textSecondary }]}>
              Masks medicine names and keeps menstrual records out of widgets/notifications.
            </Text>
          </View>
          <Switch
            value={profile.lockScreenPrivacy}
            onValueChange={(val) => updateProfile({ lockScreenPrivacy: val })}
          />
        </View>
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={[styles.toggleLabel, { color: c.text }]}>
              Enable Menstrual Tracking Module
            </Text>
          </View>
          <Switch
            value={profile.menstrualTrackingEnabled}
            onValueChange={(val) => updateProfile({ menstrualTrackingEnabled: val })}
          />
        </View>
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={[styles.toggleLabel, { color: c.text }]}>
              Butterfly Companion & Gentle Rewards
            </Text>
          </View>
          <Switch
            value={profile.gamificationEnabled}
            onValueChange={(val) => updateProfile({ gamificationEnabled: val })}
          />
        </View>
      </Card>

      {/* 7. Backup, Restore & Storage */}
      <Card>
        <SectionTitle title="Backup, Restore & Storage" subtitle="Local JSON, CSV & optional Drive" />
        {storageSummary ? (
          <Text style={[styles.storageText, { color: c.textSecondary }]}>
            Stored locally in SQLite: {storageSummary.totalRecords} records (~
            {(storageSummary.estimatedSizeBytes / 1024).toFixed(1)} KB)
          </Text>
        ) : null}
        <View style={styles.spacerSm} />
        <PrimaryButton
          label="Open Backup & Export Center"
          onPress={() => router.push('/modules/backup')}
        />
        <View style={styles.spacerSm} />
        <PrimaryButton
          label="Clear All Personal Data"
          variant="danger"
          onPress={handleClearAllConfirm}
        />
      </Card>

      {/* 8. About MyAI */}
      <Card>
        <MyAILogo variant="horizontal" size={44} showTagline />
        <Text style={[styles.aboutText, { color: c.textSecondary }]}>
          Version 1.0.0 • Package com.myai.companion{'\n'}
          Private, offline-first personal wellness & lifestyle companion. No clinical diagnosis or medical claims.
        </Text>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  formGap: {
    gap: 10,
    marginTop: 10,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  themeTile: {
    width: '48%',
    padding: 12,
    borderRadius: 14,
    gap: 6,
  },
  dotPair: {
    flexDirection: 'row',
    gap: 6,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  themeTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  shortcutList: {
    gap: 8,
    marginTop: 10,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  navRowText: {
    fontSize: 14,
    fontWeight: '600',
  },
  diagBox: {
    marginTop: 10,
    gap: 4,
  },
  diagLine: {
    fontSize: 13,
    fontWeight: '600',
  },
  diagHint: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  flexOne: {
    flex: 1,
  },
  channelList: {
    marginTop: 12,
    gap: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 10,
  },
  toggleTextCol: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  historyMini: {
    fontSize: 12,
    marginTop: 8,
  },
  storageText: {
    fontSize: 13,
    marginTop: 8,
  },
  spacerSm: {
    height: 10,
  },
  aboutText: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
});
