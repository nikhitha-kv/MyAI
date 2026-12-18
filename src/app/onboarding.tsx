import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { MyAILogo } from '@/components/brand/MyAILogo';
import {
  Card,
  Chip,
  PrimaryButton,
  ScreenContainer,
  ThemedInput,
} from '@/components/ui/Primitives';
import { requestNotificationPermission } from '@/notifications/notificationEngine';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { THEMES } from '@/theme/tokens';
import { LanguageCode, ThemePreference } from '@/types';

const THEME_OPTIONS: { id: ThemePreference; label: string; desc: string }[] = [
  { id: 'mixed_pastel', label: 'Mixed Pastel', desc: 'Lavender, blush & peach' },
  { id: 'lavender_peach', label: 'Rose & Sunset', desc: 'Rose quartz & lilac' },
  { id: 'pastel_green', label: 'Pastel Green', desc: 'Soft mint & sage' },
  { id: 'butterfly_garden', label: 'Butterfly Garden', desc: 'Cream & petal rose' },
  { id: 'dark_aqua', label: 'Dark Aqua', desc: 'Deep emerald night' },
  { id: 'galaxy', label: 'Cosmic Galaxy', desc: 'Violet aurora & stars' },
  { id: 'system', label: 'System Default', desc: 'Follow phone theme' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const updateProfile = useMyAIStore((s) => s.updateProfile);
  const saveWakeConfig = useMyAIStore((s) => s.saveWakeConfig);
  const syncSchedules = useMyAIStore((s) => s.syncSchedules);

  const [step, setStep] = useState<number>(0);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? 'Friend');
  const [heightCm, setHeightCm] = useState(String(profile?.heightCm ?? 164));
  const [currentWeightKg, setCurrentWeightKg] = useState(
    String(profile?.currentWeightKg ?? 106)
  );
  const [firstMilestoneKg, setFirstMilestoneKg] = useState(
    String(profile?.firstMilestoneKg ?? 80)
  );
  const [goalWeightKg, setGoalWeightKg] = useState(String(profile?.goalWeightKg ?? 65));
  const [themePref, setThemePref] = useState<ThemePreference>(
    profile?.themePreference ?? 'mixed_pastel'
  );
  const [language, setLanguage] = useState<LanguageCode>(profile?.language ?? 'tanglish');
  const [wakeTime, setWakeTime] = useState(profile?.wakeReferenceTime ?? '07:30');
  const [sleepTime, setSleepTime] = useState(profile?.sleepTargetTime ?? '22:30');
  const [workStart, setWorkStart] = useState(profile?.workStartTime ?? '09:30');
  const [workEnd, setWorkEnd] = useState(profile?.workEndTime ?? '18:30');
  const [hydrationTarget, setHydrationTarget] = useState(
    String(profile?.hydrationTargetMl ?? 2500)
  );
  const [menstrualEnabled, setMenstrualEnabled] = useState(
    profile?.menstrualTrackingEnabled ?? true
  );
  const [enableReminders, setEnableReminders] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleThemeSelect = async (nextPref: ThemePreference) => {
    setThemePref(nextPref);
    await updateProfile({ themePreference: nextPref });
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const h = Number.parseFloat(heightCm) || 164;
      const cw = Number.parseFloat(currentWeightKg) || 106;
      const m1 = Number.parseFloat(firstMilestoneKg) || 80;
      const gw = Number.parseFloat(goalWeightKg) || 65;
      const waterMl = Number.parseInt(hydrationTarget, 10) || 2500;

      await updateProfile({
        displayName: displayName.trim() || 'Friend',
        heightCm: h,
        startingWeightKg: cw,
        currentWeightKg: cw,
        firstMilestoneKg: m1,
        secondMilestoneKg: gw,
        goalWeightKg: gw,
        themePreference: themePref,
        language,
        wakeReferenceTime: wakeTime,
        sleepTargetTime: sleepTime,
        workStartTime: workStart,
        workEndTime: workEnd,
        hydrationTargetMl: waterMl,
        menstrualTrackingEnabled: menstrualEnabled,
        onboardingCompleted: true,
      });

      await saveWakeConfig({ alarmTime: wakeTime, enabled: enableReminders });
      if (enableReminders) {
        await requestNotificationPermission();
        await syncSchedules();
      }
      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  const handleSkipOptional = async () => {
    await updateProfile({
      displayName: displayName.trim() || 'Friend',
      themePreference: themePref,
      language,
      onboardingCompleted: true,
    });
    router.replace('/(tabs)');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <MyAILogo variant="horizontal" size={48} showTagline />
        <Text style={[styles.stepBadge, { color: c.primary, backgroundColor: c.primarySoft }]}>
          Step {step + 1} of 3
        </Text>
      </View>

      {step === 0 && (
        <Card>
          <Text style={[styles.title, { color: c.text }]}>
            Welcome to your calm companion
          </Text>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            Private, 100% offline-first, zero guilt. Everything here adapts to your rhythm.
          </Text>

          <View style={styles.spacer} />
          <ThemedInput
            label="What should MyAI call you?"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
          />

          <View style={styles.spacer} />
          <Text style={[styles.fieldLabel, { color: c.text }]}>Language Style</Text>
          <View style={styles.rowWrap}>
            <Chip
              label="English + Tanglish"
              selected={language === 'tanglish'}
              onPress={() => setLanguage('tanglish')}
            />
            <Chip
              label="English Only"
              selected={language === 'en'}
              onPress={() => setLanguage('en')}
            />
          </View>

          <View style={styles.spacer} />
          <Text style={[styles.fieldLabel, { color: c.text }]}>Choose Your Visual Theme</Text>
          <View style={styles.themeGrid}>
            {THEME_OPTIONS.map((opt) => {
              const previewPalette =
                opt.id === 'system' ? THEMES.mixed_pastel.colors : THEMES[opt.id].colors;
              const isSelected = themePref === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleThemeSelect(opt.id)}
                  style={[
                    styles.themeTile,
                    {
                      backgroundColor: previewPalette.surface,
                      borderColor: isSelected ? c.primary : previewPalette.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.swatchRow}>
                    <View style={[styles.swatchDot, { backgroundColor: previewPalette.primary }]} />
                    <View style={[styles.swatchDot, { backgroundColor: previewPalette.secondary }]} />
                    <View style={[styles.swatchDot, { backgroundColor: previewPalette.accent }]} />
                  </View>
                  <Text style={[styles.themeName, { color: previewPalette.text }]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.themeDesc, { color: previewPalette.textSecondary }]}>
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      )}

      {step === 1 && (
        <Card>
          <Text style={[styles.title, { color: c.text }]}>Gentle Baseline & Milestones</Text>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            No deadlines or crash targets — just a gentle path you can edit anytime.
          </Text>

          <View style={styles.spacer} />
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
                label="Current Weight (kg)"
                keyboardType="decimal-pad"
                value={currentWeightKg}
                onChangeText={setCurrentWeightKg}
              />
            </View>
          </View>

          <View style={styles.spacer} />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <ThemedInput
                label="First Milestone (kg)"
                keyboardType="decimal-pad"
                value={firstMilestoneKg}
                onChangeText={setFirstMilestoneKg}
              />
            </View>
            <View style={styles.col}>
              <ThemedInput
                label="Goal / Maintenance (kg)"
                keyboardType="decimal-pad"
                value={goalWeightKg}
                onChangeText={setGoalWeightKg}
              />
            </View>
          </View>

          <View style={styles.spacer} />
          <ThemedInput
            label="Daily Water Target (ml)"
            hint="Customize to what feels comfortable for you (e.g. 2500 ml)."
            keyboardType="numeric"
            value={hydrationTarget}
            onChangeText={setHydrationTarget}
          />
        </Card>
      )}

      {step === 2 && (
        <Card>
          <Text style={[styles.title, { color: c.text }]}>Rhythm, Sleep & Privacy</Text>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            MyAI respects your phone&apos;s own Clock app and only sends gentle check-ins.
          </Text>

          <View style={styles.spacer} />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <ThemedInput
                label="Phone Alarm Ref (HH:mm)"
                value={wakeTime}
                onChangeText={setWakeTime}
                placeholder="07:30"
              />
            </View>
            <View style={styles.col}>
              <ThemedInput
                label="Sleep Target (HH:mm)"
                value={sleepTime}
                onChangeText={setSleepTime}
                placeholder="22:30"
              />
            </View>
          </View>

          <View style={styles.spacer} />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <ThemedInput
                label="Work Start"
                value={workStart}
                onChangeText={setWorkStart}
                placeholder="09:30"
              />
            </View>
            <View style={styles.col}>
              <ThemedInput
                label="Work End"
                value={workEnd}
                onChangeText={setWorkEnd}
                placeholder="18:30"
              />
            </View>
          </View>

          <View style={styles.spacer} />
          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={[styles.toggleTitle, { color: c.text }]}>
                Enable Menstrual & PCOS Journal
              </Text>
              <Text style={[styles.toggleSub, { color: c.textSecondary }]}>
                Stored privately on your phone only.
              </Text>
            </View>
            <Switch value={menstrualEnabled} onValueChange={setMenstrualEnabled} />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={[styles.toggleTitle, { color: c.text }]}>
                Gentle Local Reminders
              </Text>
              <Text style={[styles.toggleSub, { color: c.textSecondary }]}>
                Request Android notification permission now.
              </Text>
            </View>
            <Switch value={enableReminders} onValueChange={setEnableReminders} />
          </View>
        </Card>
      )}

      <View style={styles.footerActions}>
        {step > 0 ? (
          <PrimaryButton
            label="Back"
            variant="ghost"
            onPress={() => setStep((s) => s - 1)}
            style={styles.flexBtn}
          />
        ) : (
          <PrimaryButton
            label="Skip for now"
            variant="ghost"
            onPress={handleSkipOptional}
            style={styles.flexBtn}
          />
        )}

        {step < 2 ? (
          <PrimaryButton
            label="Continue"
            onPress={() => setStep((s) => s + 1)}
            style={styles.flexBtn}
          />
        ) : (
          <PrimaryButton
            label={saving ? 'Saving...' : 'Begin My Rhythm'}
            disabled={saving}
            onPress={handleFinish}
            style={styles.flexBtn}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stepBadge: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  spacer: {
    height: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  themeTile: {
    width: '48%',
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  themeName: {
    fontSize: 14,
    fontWeight: '700',
  },
  themeDesc: {
    fontSize: 11,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },
  toggleText: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  flexBtn: {
    flex: 1,
  },
});
