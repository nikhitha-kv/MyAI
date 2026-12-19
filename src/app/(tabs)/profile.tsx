import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { DateTimePickerField } from '@/components/ui/DateTimePickerField';
import { Card, PrimaryButton, ScreenContainer, ThemedInput } from '@/components/ui/Primitives';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendTestNotification,
} from '@/notifications/notificationEngine';
import {
  OPENROUTER_MODELS,
  getAIProxyUrl,
  hasOpenRouterKey,
  saveAIProxyUrl,
  saveOpenRouterKey,
} from '@/services/ai/modelConfig';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { THEMES } from '@/theme/tokens';
import { LanguageCode, ThemePreference } from '@/types';

type SectionKey =
  | 'appearance'
  | 'ai'
  | 'routine'
  | 'notifications'
  | 'privacy'
  | 'about';

export default function ProfileScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const updateProfile = useMyAIStore((s) => s.updateProfile);
  const notificationPrefs = useMyAIStore((s) => s.notificationPrefs);
  const updateNotifPref = useMyAIStore((s) => s.updateNotifPref);
  const resetAllData = useMyAIStore((s) => s.resetAllData);

  const [notifPermissionGranted, setNotifPermissionGranted] = useState(true);

  const [openSection, setOpenSection] = useState<SectionKey | null>('appearance');
  const [nameInput, setNameInput] = useState(profile?.displayName ?? 'Friend');
  const [hydrationInput, setHydrationInput] = useState(
    String(profile?.hydrationTargetMl ?? 2500)
  );
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keyConfigured, setKeyConfigured] = useState(false);
  const [proxyInput, setProxyInput] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    hasOpenRouterKey().then(setKeyConfigured).catch(() => {});
    getAIProxyUrl().then((u) => setProxyInput(u ?? '')).catch(() => {});
    getNotificationPermissionStatus()
      .then((p) => setNotifPermissionGranted(p.granted))
      .catch(() => {});
  }, []);

  const toggleSection = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const themeOptions: { id: ThemePreference; label: string; sub: string; swatch: string }[] = [
    { id: 'system', label: 'System Default', sub: 'Follows Android light/dark', swatch: c.primary },
    {
      id: 'pastel_dream',
      label: THEMES.pastel_dream.name,
      sub: THEMES.pastel_dream.subtitle,
      swatch: THEMES.pastel_dream.colors.primary,
    },
    {
      id: 'dark_aqua',
      label: THEMES.dark_aqua.name,
      sub: THEMES.dark_aqua.subtitle,
      swatch: THEMES.dark_aqua.colors.primary,
    },
    {
      id: 'butterfly_garden',
      label: THEMES.butterfly_garden.name,
      sub: THEMES.butterfly_garden.subtitle,
      swatch: THEMES.butterfly_garden.colors.primary,
    },
    {
      id: 'galaxy',
      label: THEMES.galaxy.name,
      sub: THEMES.galaxy.subtitle,
      swatch: THEMES.galaxy.colors.primary,
    },
  ];

  const handleSaveAICredentials = async () => {
    if (apiKeyInput.trim()) {
      await saveOpenRouterKey(apiKeyInput);
      setApiKeyInput('');
      setKeyConfigured(true);
    }
    await saveAIProxyUrl(proxyInput);
    setStatusBanner('AI configuration saved securely on device.');
  };

  const handleClearApiKey = async () => {
    await saveOpenRouterKey('');
    setKeyConfigured(false);
    setStatusBanner('OpenRouter API key removed from device SecureStore.');
  };

  const handleResetAll = () => {
    Alert.alert(
      'Clear All Personal Data?',
      'This deletes all your local logs, conversations, medicines, and preferences. Export a backup first if needed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => {
            resetAllData().catch(() => {});
          },
        },
      ]
    );
  };

  const renderSectionHeader = (
    key: SectionKey,
    title: string,
    subtitle: string,
    icon: keyof typeof Ionicons.glyphMap
  ) => (
    <Pressable onPress={() => toggleSection(key)} style={styles.sectionHeader}>
      <View style={[styles.sectionIcon, { backgroundColor: c.primarySoft }]}>
        <Ionicons name={icon} size={18} color={c.primary} />
      </View>
      <View style={styles.sectionText}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        <Text style={[styles.sectionSub, { color: c.textMuted }]}>{subtitle}</Text>
      </View>
      <Ionicons
        name={openSection === key ? 'chevron-up' : 'chevron-down'}
        size={18}
        color={c.textMuted}
      />
    </Pressable>
  );

  return (
    <ScreenContainer>
      <Text style={[styles.pageTitle, { color: c.text }]}>Profile & Settings</Text>
      <Text style={[styles.pageSub, { color: c.textSecondary }]}>
        Your Life. Your Rhythm. Your Growth.
      </Text>

      {statusBanner ? (
        <View style={[styles.banner, { backgroundColor: c.successSoft, borderColor: c.success }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>{statusBanner}</Text>
        </View>
      ) : null}

      {/* 1. Appearance & Language */}
      <Card style={styles.card}>
        {renderSectionHeader('appearance', 'Appearance & Language', 'Themes, reduced motion & language', 'color-palette-outline')}
        {openSection === 'appearance' ? (
          <View style={styles.sectionBody}>
            <View style={styles.themeGrid}>
              {themeOptions.map((opt) => {
                const selected = profile?.themePreference === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      updateProfile({ themePreference: opt.id }).catch(() => {});
                    }}
                    style={[
                      styles.themeChip,
                      {
                        backgroundColor: selected ? c.primarySoft : c.surfaceTint,
                        borderColor: selected ? c.primary : c.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.swatch, { backgroundColor: opt.swatch }]} />
                    <View style={styles.flex1}>
                      <Text style={[styles.chipTitle, { color: c.text }]}>{opt.label}</Text>
                      <Text style={[styles.chipSub, { color: c.textMuted }]}>{opt.sub}</Text>
                    </View>
                    {selected ? <Ionicons name="checkmark-circle" size={18} color={c.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.rowBetween}>
              <View style={styles.flex1}>
                <Text style={[styles.rowLabel, { color: c.text }]}>Reduced Motion</Text>
                <Text style={[styles.rowSub, { color: c.textMuted }]}>
                  Minimizes floating & wing animations
                </Text>
              </View>
              <Switch
                value={profile?.reducedMotion ?? false}
                onValueChange={(val) => {
                  updateProfile({ reducedMotion: val }).catch(() => {});
                }}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Language</Text>
            <View style={styles.langRow}>
              {(['en', 'tanglish'] as LanguageCode[]).map((code) => {
                const active = (profile?.language ?? 'en') === code;
                return (
                  <Pressable
                    key={code}
                    onPress={() => {
                      updateProfile({ language: code }).catch(() => {});
                    }}
                    style={[
                      styles.langChip,
                      {
                        backgroundColor: active ? c.primary : c.surfaceTint,
                        borderColor: active ? c.primary : c.border,
                      },
                    ]}
                  >
                    <Text style={[styles.langText, { color: active ? c.primaryText : c.text }]}>
                      {code === 'en' ? 'English (Default)' : 'English + Tanglish'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </Card>

      {/* 2. AI Companion */}
      <Card style={styles.card}>
        {renderSectionHeader(
          'ai',
          'AI Companion (OpenRouter)',
          profile?.aiCloudEnabled ? `Cloud: ${profile.aiModel}` : 'Offline Deterministic Mode',
          'sparkles-outline'
        )}
        {openSection === 'ai' ? (
          <View style={styles.sectionBody}>
            <View style={styles.rowBetween}>
              <View style={styles.flex1}>
                <Text style={[styles.rowLabel, { color: c.text }]}>Enable Cloud AI</Text>
                <Text style={[styles.rowSub, { color: c.textMuted }]}>
                  Sends minimal authorized context only; offline fallback always stays active.
                </Text>
              </View>
              <Switch
                value={profile?.aiCloudEnabled ?? false}
                onValueChange={(val) => {
                  updateProfile({ aiCloudEnabled: val }).catch(() => {});
                }}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Model Selection</Text>
            {OPENROUTER_MODELS.map((m) => {
              const selected = (profile?.aiModel ?? OPENROUTER_MODELS[0]!.id) === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    updateProfile({ aiModel: m.id }).catch(() => {});
                  }}
                  style={[
                    styles.modelOption,
                    {
                      backgroundColor: selected ? c.primarySoft : c.surfaceTint,
                      borderColor: selected ? c.primary : c.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[styles.chipTitle, { color: c.text }]}>{m.label}</Text>
                  <Text style={[styles.chipSub, { color: c.textMuted }]}>{m.description}</Text>
                </Pressable>
              );
            })}

            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>
              OpenRouter API Key ({keyConfigured ? 'Stored in SecureStore ✓' : 'Not set'})
            </Text>
            <ThemedInput
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="sk-or-v1-... (stored on device only)"
              secureTextEntry
            />
            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>
              Optional Proxy URL (Recommended for production)
            </Text>
            <ThemedInput
              value={proxyInput}
              onChangeText={setProxyInput}
              placeholder="https://your-proxy.example.com/chat"
            />
            <View style={styles.btnRow}>
              <PrimaryButton
                label="Save AI Config"
                onPress={() => {
                  handleSaveAICredentials().catch(() => {});
                }}
                style={styles.flex1}
              />
              {keyConfigured ? (
                <Pressable
                  onPress={() => {
                    handleClearApiKey().catch(() => {});
                  }}
                  style={[styles.secondaryBtn, { backgroundColor: c.dangerSoft }]}
                >
                  <Text style={[styles.secondaryBtnText, { color: c.danger }]}>Clear Key</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </Card>

      {/* 3. Daily Routine & Profile */}
      <Card style={styles.card}>
        {renderSectionHeader('routine', 'Daily Routine & Goals', 'Name, wake, sleep, work & water', 'time-outline')}
        {openSection === 'routine' ? (
          <View style={styles.sectionBody}>
            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Display Name</Text>
            <ThemedInput value={nameInput} onChangeText={setNameInput} placeholder="Your name" />

            <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>
              Daily Water Target (ml)
            </Text>
            <ThemedInput
              value={hydrationInput}
              onChangeText={setHydrationInput}
              keyboardType="numeric"
              placeholder="2500"
            />

            <DateTimePickerField
              label="Phone Alarm Reference Time"
              mode="time"
              value={profile?.wakeReferenceTime ?? '07:30'}
              onChange={(val) => {
                updateProfile({ wakeReferenceTime: val }).catch(() => {});
              }}
            />

            <DateTimePickerField
              label="Bedtime Goal"
              mode="time"
              value={profile?.sleepTargetTime ?? '22:30'}
              onChange={(val) => {
                updateProfile({ sleepTargetTime: val }).catch(() => {});
              }}
            />

            <DateTimePickerField
              label="Work Hours Start (Movement Reminders)"
              mode="time"
              value={profile?.workStartTime ?? '09:30'}
              onChange={(val) => {
                updateProfile({ workStartTime: val }).catch(() => {});
              }}
            />

            <DateTimePickerField
              label="Work Hours End"
              mode="time"
              value={profile?.workEndTime ?? '18:30'}
              onChange={(val) => {
                updateProfile({ workEndTime: val }).catch(() => {});
              }}
            />

            <PrimaryButton
              label="Save Name & Water Target"
              onPress={() => {
                const ml = Math.max(500, Math.min(6000, Number(hydrationInput) || 2500));
                updateProfile({
                  displayName: nameInput.trim() || 'Friend',
                  hydrationTargetMl: ml,
                })
                  .then(() => setStatusBanner('Profile routine updated.'))
                  .catch(() => {});
              }}
            />
          </View>
        ) : null}
      </Card>

      {/* 4. Notifications */}
      <Card style={styles.card}>
        {renderSectionHeader(
          'notifications',
          'Notifications & Diagnostics',
          notifPermissionGranted ? 'Permissions granted' : 'Permission needed',
          'notifications-outline'
        )}
        {openSection === 'notifications' ? (
          <View style={styles.sectionBody}>
            {!notifPermissionGranted ? (
              <PrimaryButton
                label="Grant Notification Permission"
                onPress={() => {
                  requestNotificationPermission()
                    .then(setNotifPermissionGranted)
                    .catch(() => {});
                }}
              />
            ) : null}
            {notificationPrefs.map((pref) => (
              <View key={pref.channelKey} style={styles.rowBetween}>
                <Text style={[styles.rowLabel, { color: c.text, textTransform: 'capitalize' }]}>
                  {pref.channelKey} reminders
                </Text>
                <Switch
                  value={pref.enabled}
                  onValueChange={(val) => {
                    updateNotifPref(pref.channelKey, { enabled: val }).catch(() => {});
                  }}
                />
              </View>
            ))}
            <View style={styles.btnRow}>
              <PrimaryButton
                label="Test Notification"
                onPress={() => {
                  sendTestNotification().catch(() => {});
                }}
                style={styles.flex1}
              />
              <Pressable
                onPress={() => router.push('/modules/medicine')}
                style={[styles.secondaryBtn, { backgroundColor: c.primarySoft }]}
              >
                <Text style={[styles.secondaryBtnText, { color: c.primary }]}>Diagnostics</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Card>

      {/* 5. Privacy & Backup */}
      <Card style={styles.card}>
        {renderSectionHeader('privacy', 'Privacy, Backup & Data', 'Local SQLite, JSON/CSV & cycle toggle', 'shield-checkmark-outline')}
        {openSection === 'privacy' ? (
          <View style={styles.sectionBody}>
            <View style={styles.rowBetween}>
              <View style={styles.flex1}>
                <Text style={[styles.rowLabel, { color: c.text }]}>Lock-Screen Privacy</Text>
                <Text style={[styles.rowSub, { color: c.textMuted }]}>
                  Hides medicine names in notifications
                </Text>
              </View>
              <Switch
                value={profile?.lockScreenPrivacy ?? true}
                onValueChange={(val) => {
                  updateProfile({ lockScreenPrivacy: val }).catch(() => {});
                }}
              />
            </View>
            <View style={styles.rowBetween}>
              <View style={styles.flex1}>
                <Text style={[styles.rowLabel, { color: c.text }]}>Menstrual & PCOS Module</Text>
                <Text style={[styles.rowSub, { color: c.textMuted }]}>
                  100% private & stored locally on device
                </Text>
              </View>
              <Switch
                value={profile?.menstrualTrackingEnabled ?? true}
                onValueChange={(val) => {
                  updateProfile({ menstrualTrackingEnabled: val }).catch(() => {});
                }}
              />
            </View>
            <PrimaryButton
              label="Open Backup & Export"
              onPress={() => router.push('/modules/backup')}
            />
            <Pressable
              onPress={handleResetAll}
              style={[styles.dangerBtn, { backgroundColor: c.dangerSoft }]}
            >
              <Text style={[styles.dangerText, { color: c.danger }]}>Delete All Local Data</Text>
            </Pressable>
          </View>
        ) : null}
      </Card>

      {/* 6. About */}
      <Card style={styles.card}>
        {renderSectionHeader('about', 'About MyAI 2.0', 'Offline-first AI Life Companion', 'information-circle-outline')}
        {openSection === 'about' ? (
          <View style={styles.sectionBody}>
            <Text style={[styles.rowSub, { color: c.textSecondary }]}>
              MyAI v2.0.0 • Built with Expo SDK 58, SQLite + Drizzle ORM, Reanimated & Kotlin native Android widgets.
              Nutrition and cycle predictions are personal estimates only and never medical advice.
            </Text>
          </View>
        ) : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
  },
  pageSub: {
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 14,
  },
  banner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    padding: 14,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionBody: {
    marginTop: 14,
    gap: 12,
  },
  themeGrid: {
    gap: 8,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  flex1: {
    flex: 1,
  },
  chipTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  chipSub: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  langText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  modelOption: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    gap: 2,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  secondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  dangerBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  dangerText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
