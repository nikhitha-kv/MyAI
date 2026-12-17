import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { SimpleBarChart } from '@/components/charts/SvgCharts';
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
import { formatDisplayTime, formatShortDate } from '@/utils/date';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function MovementTrackerScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const weeklyMovement = useMyAIStore((s) => s.weeklyMovement);
  const notificationPrefs = useMyAIStore((s) => s.notificationPrefs);

  const logMovementBreak = useMyAIStore((s) => s.logMovementBreak);
  const removeMovementLog = useMyAIStore((s) => s.removeMovementLog);
  const updateNotifPref = useMyAIStore((s) => s.updateNotifPref);

  const movePref = notificationPrefs.find((p) => p.channelKey === 'movement');
  const [intervalMin, setIntervalMin] = useState(String(movePref?.intervalMinutes ?? 60));
  const [startTime, setStartTime] = useState(movePref?.startTime ?? '09:30');
  const [endTime, setEndTime] = useState(movePref?.endTime ?? '18:30');
  const [activeDays, setActiveDays] = useState<number[]>(
    movePref?.activeDays ?? [1, 2, 3, 4, 5]
  );
  const [customNote, setCustomNote] = useState('Short walk / stretch');
  const [renderNowMs, setRenderNowMs] = useState(() => Date.now());

  if (!profile) return null;
  const t = getTranslations(profile.language);
  const doneToday = todayMovement.filter((m) => m.status === 'done');
  const totalMinutesToday = doneToday.reduce((sum, m) => sum + m.durationMin, 0);

  const isPaused = Boolean(
    movePref?.pauseUntil && new Date(movePref.pauseUntil).getTime() > renderNowMs
  );

  const chartData = weeklyMovement.map((d) => ({
    label: formatShortDate(d.dateKey).split(' ')[0] ?? d.dateKey.slice(8),
    value: d.doneCount,
  }));

  const toggleDay = (d: number) => {
    setActiveDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const handleSaveSchedule = async () => {
    await updateNotifPref('movement', {
      intervalMinutes: Math.max(30, Number.parseInt(intervalMin, 10) || 60),
      startTime,
      endTime,
      activeDays,
    });
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Movement & Breaks"
        subtitle="Gentle stretch & walk nudges during work hours"
      />

      <Card elevated>
        <SectionTitle
          title={t.prompts.movementBreak}
          subtitle={`${doneToday.length} breaks completed today (${totalMinutesToday} min)`}
        />
        <View style={styles.spacer} />
        <ThemedInput
          label="Activity Note (optional)"
          value={customNote}
          onChangeText={setCustomNote}
        />
        <View style={styles.actionRow}>
          <PrimaryButton
            label={t.actions.done}
            compact
            onPress={() => logMovementBreak('done', 5, customNote)}
            style={styles.flexOne}
          />
          <PrimaryButton
            label={t.actions.snooze}
            compact
            variant="secondary"
            onPress={() => logMovementBreak('snoozed', 0)}
            style={styles.flexOne}
          />
          <PrimaryButton
            label="Skip today"
            compact
            variant="ghost"
            onPress={() => logMovementBreak('skipped', 0)}
            style={styles.flexOne}
          />
        </View>
        <Text style={[styles.noteHint, { color: c.textMuted }]}>
          Note: MyAI logs break check-ins without claiming step counts unless a pedometer integration is configured.
        </Text>
      </Card>

      <Card>
        <SectionTitle title="7-Day Movement Consistency" subtitle="Completed breaks per day" />
        <View style={styles.chartWrap}>
          <SimpleBarChart data={chartData} targetValue={4} barColor={c.movement} />
        </View>
      </Card>

      {movePref && (
        <Card>
          <SectionTitle title="Workday Reminder Schedule" subtitle="Pause during meetings anytime" />
          <View style={styles.formGap}>
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                Enable Movement Reminders
              </Text>
              <Switch
                value={movePref.enabled}
                onValueChange={(val) => updateNotifPref('movement', { enabled: val })}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                {isPaused ? 'Focus / Meeting Pause Active (2h)' : 'Meeting / Focus Mode'}
              </Text>
              <PrimaryButton
                label={isPaused ? 'Resume' : 'Pause 2h'}
                compact
                variant="secondary"
                onPress={() => {
                  const now = Date.now();
                  setRenderNowMs(now);
                  updateNotifPref('movement', {
                    pauseUntil: isPaused
                      ? null
                      : new Date(now + 2 * 3600_000).toISOString(),
                  });
                }}
              />
            </View>
            <View style={styles.chipRow}>
              {[45, 60, 90].map((mins) => (
                <Chip
                  key={mins}
                  label={`Every ${mins} min`}
                  selected={intervalMin === String(mins)}
                  onPress={() => setIntervalMin(String(mins))}
                />
              ))}
            </View>
            <View style={styles.twoCol}>
              <View style={styles.flexOne}>
                <ThemedInput label="Work Start" value={startTime} onChangeText={setStartTime} />
              </View>
              <View style={styles.flexOne}>
                <ThemedInput label="Work End" value={endTime} onChangeText={setEndTime} />
              </View>
            </View>
            <View style={styles.chipRow}>
              {WEEKDAYS.map((lbl, idx) => (
                <Chip
                  key={lbl}
                  label={lbl}
                  selected={activeDays.includes(idx)}
                  onPress={() => toggleDay(idx)}
                />
              ))}
            </View>
            <PrimaryButton label="Save Movement Schedule" onPress={handleSaveSchedule} />
          </View>
        </Card>
      )}

      <Card>
        <SectionTitle title="Today's Break Log" />
        {todayMovement.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState title="No breaks logged yet" message={t.common.emptyStateGentle} />
          </View>
        ) : (
          <View style={styles.formGap}>
            {todayMovement.map((m) => (
              <View
                key={m.id}
                style={[styles.logRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.logTitle, { color: c.text }]}>
                    {m.status.toUpperCase()} {m.activityLabel ? `• ${m.activityLabel}` : ''}
                  </Text>
                  <Text style={[styles.logSub, { color: c.textSecondary }]}>
                    {formatDisplayTime(m.loggedAt.slice(11, 16))}
                  </Text>
                </View>
                <Pressable onPress={() => removeMovementLog(m.id)}>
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
  spacer: {
    height: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  flexOne: {
    flex: 1,
  },
  noteHint: {
    fontSize: 11,
    marginTop: 10,
    lineHeight: 16,
  },
  chartWrap: {
    marginTop: 10,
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  logTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  logSub: {
    fontSize: 12,
  },
});
