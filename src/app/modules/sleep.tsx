import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { SimpleBarChart } from '@/components/charts/SvgCharts';
import { DateTimePickerField } from '@/components/ui/DateTimePickerField';
import { ModuleHeader } from '@/components/ui/ModuleHeader';
import {
  Card,
  Chip,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import { getTranslations } from '@/localization/translations';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import {
  addMinutesToHHmm,
  formatDisplayTime,
  formatShortDate,
  getMinutesBetweenHHmm,
} from '@/utils/date';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SleepAndWakeScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const wakeConfig = useMyAIStore((s) => s.wakeConfig);
  const todaySleep = useMyAIStore((s) => s.todaySleep);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);

  const saveWakeConfig = useMyAIStore((s) => s.saveWakeConfig);
  const respondWakeCheckin = useMyAIStore((s) => s.respondWakeCheckin);
  const saveSleepEntry = useMyAIStore((s) => s.saveSleepEntry);
  const removeSleepEntry = useMyAIStore((s) => s.removeSleepEntry);

  const [alarmTime, setAlarmTime] = useState(wakeConfig?.alarmTime ?? '07:30');
  const [checkinDelay, setCheckinDelay] = useState(
    String(wakeConfig?.checkinDelayMin ?? 2)
  );
  const [followupDelay, setFollowupDelay] = useState(
    String(wakeConfig?.followupDelayMin ?? 5)
  );
  const [maxFollowups, setMaxFollowups] = useState(
    String(wakeConfig?.maxFollowups ?? 2)
  );
  const [activeDays, setActiveDays] = useState<number[]>(
    wakeConfig?.activeDays ?? [0, 1, 2, 3, 4, 5, 6]
  );

  const [bedtimeHHmm, setBedtimeHHmm] = useState('22:45');
  const [wakeHHmm, setWakeHHmm] = useState(wakeConfig?.alarmTime ?? '07:30');
  const [quality, setQuality] = useState(4);
  const [notes, setNotes] = useState('');
  const [wakeMsg, setWakeMsg] = useState<string | null>(null);

  if (!profile || !wakeConfig) return null;
  const t = getTranslations(profile.language);

  const toggleDay = (dayIndex: number) => {
    setActiveDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex].sort()
    );
  };

  const handleSaveWakeConfig = async () => {
    await saveWakeConfig({
      alarmTime,
      activeDays,
      checkinDelayMin: Math.max(0, Number.parseInt(checkinDelay, 10) || 2),
      followupDelayMin: Math.max(1, Number.parseInt(followupDelay, 10) || 5),
      maxFollowups: Math.max(0, Math.min(5, Number.parseInt(maxFollowups, 10) || 2)),
    });
    setWakeMsg('Reference alarm check-in settings saved.');
  };

  const handleWakeAction = async (status: 'awake' | 'snoozed' | 'dismissed') => {
    await respondWakeCheckin(status);
    setWakeMsg(
      status === 'awake'
        ? 'Good morning! Wake-up time recorded gently.'
        : status === 'snoozed'
          ? `Snoozed check-in by ${wakeConfig.followupDelayMin} minutes.`
          : 'No worries — take your time.'
    );
  };

  const handleLogSleep = async () => {
    const durationMin = getMinutesBetweenHHmm(bedtimeHHmm, wakeHHmm);
    await saveSleepEntry({
      bedtimeIso: bedtimeHHmm,
      wakeTimeIso: wakeHHmm,
      durationMinutes: durationMin,
      qualityRating: quality,
      notes,
    });
    setNotes('');
  };

  const chartData = [...sleepLogs]
    .slice(0, 7)
    .reverse()
    .map((s) => ({
      label: formatShortDate(s.dateKey).split(' ')[0] ?? s.dateKey.slice(8),
      value: Math.round((s.durationMinutes / 60) * 10) / 10,
    }));

  const previewCheckin = addMinutesToHHmm(alarmTime, Number.parseInt(checkinDelay, 10) || 2);
  const previewFollowup = addMinutesToHHmm(
    previewCheckin,
    Number.parseInt(followupDelay, 10) || 5
  );

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Wake-up & Sleep"
        subtitle="Uses your phone's Clock alarm as reference — never replaces it"
      />

      {/* Interactive Morning Check-in Card */}
      <Card elevated>
        <SectionTitle
          title={t.prompts.morningWake}
          subtitle={
            todaySleep?.wakeCheckinStatus === 'awake'
              ? `Checked in awake today`
              : `Reference Clock alarm: ${formatDisplayTime(wakeConfig.alarmTime)}`
          }
        />
        <View style={styles.actionRow}>
          <PrimaryButton
            label={t.actions.awake}
            compact
            onPress={() => handleWakeAction('awake')}
            style={styles.flexOne}
          />
          <PrimaryButton
            label={t.actions.snooze}
            compact
            variant="secondary"
            onPress={() => handleWakeAction('snoozed')}
            style={styles.flexOne}
          />
          <PrimaryButton
            label={t.actions.notNow}
            compact
            variant="ghost"
            onPress={() => handleWakeAction('dismissed')}
            style={styles.flexOne}
          />
        </View>
        {wakeMsg ? (
          <Text style={[styles.feedback, { color: c.primary }]}>{wakeMsg}</Text>
        ) : null}
      </Card>

      {/* Manual Sleep Log */}
      <Card>
        <SectionTitle
          title="Log Sleep Manually"
          subtitle="Manual tracking always works — MyAI never guesses sleep from screen lock"
        />
        <View style={styles.formGap}>
          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <DateTimePickerField
                label="Bedtime"
                mode="time"
                value={bedtimeHHmm}
                onChange={setBedtimeHHmm}
              />
            </View>
            <View style={styles.flexOne}>
              <DateTimePickerField
                label="Wake Time"
                mode="time"
                value={wakeHHmm}
                onChange={setWakeHHmm}
              />
            </View>
          </View>
          <Text style={[styles.fieldLbl, { color: c.text }]}>Sleep Quality (1–5)</Text>
          <View style={styles.chipRow}>
            {[1, 2, 3, 4, 5].map((q) => (
              <Chip
                key={q}
                label={`${q} ★`}
                selected={quality === q}
                onPress={() => setQuality(q)}
              />
            ))}
          </View>
          <ThemedInput label="Notes (optional)" value={notes} onChangeText={setNotes} />
          <PrimaryButton label="Save Sleep Record" onPress={handleLogSleep} />
        </View>
      </Card>

      {chartData.length > 0 && (
        <Card>
          <SectionTitle title="Recent Sleep Hours" />
          <View style={styles.chartWrap}>
            <SimpleBarChart data={chartData} targetValue={8} barColor={c.sleep} unit="h" />
          </View>
        </Card>
      )}

      {/* Reference Alarm Configuration */}
      <Card>
        <SectionTitle
          title="Phone Alarm Reference Settings"
          subtitle={`Check-in at ${formatDisplayTime(previewCheckin)} • Follow-up at ${formatDisplayTime(previewFollowup)}`}
        />
        <View style={styles.formGap}>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: c.text }]}>Enable Wake-up Check-ins</Text>
            <Switch
              value={wakeConfig.enabled}
              onValueChange={(val) => saveWakeConfig({ enabled: val })}
            />
          </View>
          <DateTimePickerField
            label="Android Clock Alarm Time"
            mode="time"
            value={alarmTime}
            onChange={setAlarmTime}
          />
          <Text style={[styles.fieldLbl, { color: c.textMuted }]}>
            MyAI does not create or edit Android Clock alarms; keep this in sync manually.
          </Text>
          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Check-in Delay (min)"
                keyboardType="numeric"
                value={checkinDelay}
                onChangeText={setCheckinDelay}
              />
            </View>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Follow-up Delay (min)"
                keyboardType="numeric"
                value={followupDelay}
                onChangeText={setFollowupDelay}
              />
            </View>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Max Follow-ups"
                keyboardType="numeric"
                value={maxFollowups}
                onChangeText={setMaxFollowups}
              />
            </View>
          </View>
          <View style={styles.chipRow}>
            {WEEKDAY_LABELS.map((lbl, idx) => (
              <Chip
                key={lbl}
                label={lbl}
                selected={activeDays.includes(idx)}
                onPress={() => toggleDay(idx)}
              />
            ))}
          </View>
          <PrimaryButton label="Save Check-in Settings" onPress={handleSaveWakeConfig} />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Sleep History" />
        {sleepLogs.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No sleep records yet"
              message="Log bedtime and wake time whenever you want to track rest."
            />
          </View>
        ) : (
          <View style={styles.formGap}>
            {sleepLogs.map((s) => (
              <View
                key={s.id}
                style={[styles.histRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.histTitle, { color: c.text }]}>
                    {s.dateKey} • {(s.durationMinutes / 60).toFixed(1)} hrs • {s.qualityRating}★
                  </Text>
                  <Text style={[styles.histSub, { color: c.textSecondary }]}>
                    Wake check-in: {s.wakeCheckinStatus}
                    {s.notes ? ` • ${s.notes}` : ''}
                  </Text>
                </View>
                <Pressable onPress={() => removeSleepEntry(s.id)}>
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  flexOne: {
    flex: 1,
  },
  feedback: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
  },
  formGap: {
    gap: 10,
    marginTop: 10,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  fieldLbl: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chartWrap: {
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
  spacer: {
    marginTop: 10,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  histTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  histSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
