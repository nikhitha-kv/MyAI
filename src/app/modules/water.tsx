import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { WATER_PRESET_LABELS, WATER_PRESETS_ML } from '@/constants/defaults';
import { ProgressRing, SimpleBarChart } from '@/components/charts/SvgCharts';
import {
  AnimatedProgressBar,
  AnimatedWaterWave,
  BouncyPressable,
  GradientSurface,
} from '@/components/ui/AnimatedPrimitives';
import { DateTimePickerField } from '@/components/ui/DateTimePickerField';
import { ModuleHeader } from '@/components/ui/ModuleHeader';
import {
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import { getTranslations } from '@/localization/translations';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { formatDisplayTime, formatShortDate } from '@/utils/date';

export default function HydrationTrackerScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const todayHydrationLogs = useMyAIStore((s) => s.todayHydrationLogs);
  const weeklyHydration = useMyAIStore((s) => s.weeklyHydration);
  const notificationPrefs = useMyAIStore((s) => s.notificationPrefs);

  const logWater = useMyAIStore((s) => s.logWater);
  const editWaterLog = useMyAIStore((s) => s.editWaterLog);
  const removeWaterLog = useMyAIStore((s) => s.removeWaterLog);
  const undoLastWater = useMyAIStore((s) => s.undoLastWater);
  const updateProfile = useMyAIStore((s) => s.updateProfile);
  const updateNotifPref = useMyAIStore((s) => s.updateNotifPref);

  const [customMl, setCustomMl] = useState('300');
  const [targetInput, setTargetInput] = useState(
    String(profile?.hydrationTargetMl ?? 2500)
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingVal, setEditingVal] = useState('');

  const hydrationPref = notificationPrefs.find((p) => p.channelKey === 'hydration');
  const [intervalText, setIntervalText] = useState(
    String(hydrationPref?.intervalMinutes ?? 90)
  );
  const [startText, setStartText] = useState(hydrationPref?.startTime ?? '08:30');
  const [endText, setEndText] = useState(hydrationPref?.endTime ?? '21:00');
  const [quietStartText, setQuietStartText] = useState(
    hydrationPref?.quietStart ?? '22:00'
  );
  const [quietEndText, setQuietEndText] = useState(hydrationPref?.quietEnd ?? '07:30');
  const [renderNowMs, setRenderNowMs] = useState(() => Date.now());

  if (!profile) return null;

  const t = getTranslations(profile.language);
  const targetMl = profile.hydrationTargetMl;
  const pct = Math.min(100, Math.round((todayWaterMl / Math.max(1, targetMl)) * 100));

  const chartData = weeklyHydration.map((d) => ({
    label: formatShortDate(d.dateKey).split(' ')[0] ?? d.dateKey.slice(8),
    value: d.totalMl,
  }));

  const handleLogCustom = async () => {
    const ml = Number.parseInt(customMl, 10);
    if (!Number.isFinite(ml) || ml <= 0) return;
    await logWater(ml);
  };

  const handleSaveTarget = async () => {
    const val = Number.parseInt(targetInput, 10);
    if (!Number.isFinite(val) || val < 300) return;
    await updateProfile({ hydrationTargetMl: val });
  };

  const handleSaveReminders = async () => {
    const interval = Math.max(30, Number.parseInt(intervalText, 10) || 90);
    await updateNotifPref('hydration', {
      intervalMinutes: interval,
      startTime: startText,
      endTime: endText,
      quietStart: quietStartText,
      quietEnd: quietEndText,
    });
  };

  const isPaused = Boolean(
    hydrationPref?.pauseUntil && new Date(hydrationPref.pauseUntil).getTime() > renderNowMs
  );

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Hydration Tracker"
        subtitle={
          todayWaterMl >= targetMl ? t.prompts.hydrationGoalDone : t.prompts.waterQuestion
        }
        rightNode={
          <PrimaryButton
            label={t.actions.undo}
            compact
            variant="ghost"
            onPress={() => undoLastWater()}
          />
        }
      />

      <GradientSurface
        startColor={c.surfaceElevated}
        endColor={c.waterSoft}
        borderColor={c.border}
      >
        <View style={styles.heroRow}>
          <ProgressRing
            progressPct={pct}
            size={112}
            strokeWidth={12}
            color={c.water}
            label={`${pct}%`}
            sublabel="Water"
          />
          <View style={styles.heroInfo}>
            <Text style={[styles.totalText, { color: c.text }]}>{todayWaterMl} ml</Text>
            <Text style={[styles.targetText, { color: c.textSecondary }]}>
              of your {targetMl} ml daily goal
            </Text>
            <AnimatedWaterWave progressPct={pct} height={18} />
            <AnimatedProgressBar progressPct={pct} color={c.water} height={8} />
            <Text style={[styles.hintText, { color: c.water }]}>
              {todayWaterMl >= targetMl
                ? 'Goal achieved — gentle reminders paused for today!'
                : `${Math.max(0, targetMl - todayWaterMl)} ml remaining`}
            </Text>
          </View>
        </View>

        <View style={styles.presetRow}>
          {(profile?.hydrationPresetsMl?.length ? profile.hydrationPresetsMl : WATER_PRESETS_ML).map((ml) => (
            <BouncyPressable
              key={ml}
              onPress={() => logWater(ml)}
              style={styles.flexOne}
            >
              <View
                style={[
                  styles.presetBtn,
                  {
                    backgroundColor: c.surface,
                    borderColor: c.water,
                  },
                ]}
              >
                <Ionicons name="water" size={16} color={c.water} />
                <Text style={[styles.presetLabel, { color: c.water }]}>
                  {WATER_PRESET_LABELS[ml] ?? `${ml} ml`}
                </Text>
                <Text style={[styles.presetMl, { color: c.textSecondary }]}>{ml} ml</Text>
              </View>
            </BouncyPressable>
          ))}
        </View>

        <View style={styles.customRow}>
          <View style={styles.flexOne}>
            <ThemedInput
              keyboardType="numeric"
              value={customMl}
              onChangeText={setCustomMl}
              placeholder="Custom ml"
            />
          </View>
          <PrimaryButton label="Add Custom" onPress={handleLogCustom} />
        </View>
      </GradientSurface>

      <Card>
        <SectionTitle title="7-Day Hydration Flow" subtitle="Daily totals in ml" />
        <View style={styles.chartWrap}>
          <SimpleBarChart data={chartData} targetValue={targetMl} barColor={c.water} />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Today's Entries" subtitle="Tap edit or delete to adjust" />
        {todayHydrationLogs.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState title="No water logged today" message={t.common.emptyStateGentle} />
          </View>
        ) : (
          <View style={styles.logList}>
            {todayHydrationLogs.map((entry) => (
              <View
                key={entry.id}
                style={[styles.logRow, { backgroundColor: c.backgroundSecondary }]}
              >
                {editingId === entry.id ? (
                  <View style={styles.editInline}>
                    <View style={styles.flexOne}>
                      <ThemedInput
                        keyboardType="numeric"
                        value={editingVal}
                        onChangeText={setEditingVal}
                      />
                    </View>
                    <PrimaryButton
                      label="Save"
                      compact
                      onPress={async () => {
                        const val = Number.parseInt(editingVal, 10);
                        if (val > 0) await editWaterLog(entry.id, val);
                        setEditingId(null);
                      }}
                    />
                  </View>
                ) : (
                  <>
                    <View>
                      <Text style={[styles.logAmount, { color: c.text }]}>
                        +{entry.amountMl} ml
                      </Text>
                      <Text style={[styles.logTime, { color: c.textSecondary }]}>
                        {formatDisplayTime(entry.loggedAt.slice(11, 16))}
                      </Text>
                    </View>
                    <View style={styles.rowActions}>
                      <Pressable
                        onPress={() => {
                          setEditingId(entry.id);
                          setEditingVal(String(entry.amountMl));
                        }}
                      >
                        <Ionicons name="create-outline" size={18} color={c.primary} />
                      </Pressable>
                      <Pressable onPress={() => removeWaterLog(entry.id)}>
                        <Ionicons name="trash-outline" size={18} color={c.danger} />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle
          title="Your Hydration Target & Reminders"
          subtitle="User-defined target; stops automatically after reaching goal"
        />
        <View style={styles.formGap}>
          <View style={styles.customRow}>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Daily Target (ml)"
                keyboardType="numeric"
                value={targetInput}
                onChangeText={setTargetInput}
              />
            </View>
            <PrimaryButton label="Update" compact onPress={handleSaveTarget} />
          </View>

          {hydrationPref ? (
            <>
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: c.text }]}>
                  Enable Hydration Reminders
                </Text>
                <Switch
                  value={hydrationPref.enabled}
                  onValueChange={(val) => updateNotifPref('hydration', { enabled: val })}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: c.text }]}>
                  {isPaused ? 'Paused for 4 hours' : 'Pause reminders for 4 hours'}
                </Text>
                <PrimaryButton
                  label={isPaused ? 'Resume' : 'Pause 4h'}
                  compact
                  variant="secondary"
                  onPress={() => {
                    const now = Date.now();
                    setRenderNowMs(now);
                    updateNotifPref('hydration', {
                      pauseUntil: isPaused
                        ? null
                        : new Date(now + 4 * 3600_000).toISOString(),
                    });
                  }}
                />
              </View>

              <ThemedInput
                label="Reminder Interval (minutes)"
                keyboardType="numeric"
                value={intervalText}
                onChangeText={setIntervalText}
              />
              <View style={styles.twoCol}>
                <View style={styles.flexOne}>
                  <DateTimePickerField
                    label="Active Start"
                    mode="time"
                    value={startText}
                    onChange={setStartText}
                  />
                </View>
                <View style={styles.flexOne}>
                  <DateTimePickerField
                    label="Active End"
                    mode="time"
                    value={endText}
                    onChange={setEndText}
                  />
                </View>
              </View>
              <View style={styles.twoCol}>
                <View style={styles.flexOne}>
                  <DateTimePickerField
                    label="Quiet Start"
                    mode="time"
                    value={quietStartText}
                    onChange={setQuietStartText}
                  />
                </View>
                <View style={styles.flexOne}>
                  <DateTimePickerField
                    label="Quiet End"
                    mode="time"
                    value={quietEndText}
                    onChange={setQuietEndText}
                  />
                </View>
              </View>
              <PrimaryButton label="Save Reminder Schedule" onPress={handleSaveReminders} />
            </>
          ) : null}
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  heroInfo: {
    flex: 1,
    gap: 3,
  },
  totalText: {
    fontSize: 26,
    fontWeight: '800',
  },
  targetText: {
    fontSize: 13,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  presetBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '800',
  },
  presetLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  presetMl: {
    fontSize: 10,
    textAlign: 'center',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  flexOne: {
    flex: 1,
  },
  chartWrap: {
    marginTop: 12,
  },
  spacer: {
    marginTop: 10,
  },
  logList: {
    gap: 8,
    marginTop: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
  },
  editInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  logTime: {
    fontSize: 12,
  },
  rowActions: {
    flexDirection: 'row',
    gap: 12,
  },
  formGap: {
    gap: 10,
    marginTop: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
});
