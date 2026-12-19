import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateTimePickerField } from '@/components/ui/DateTimePickerField';
import { ModuleHeader } from '@/components/ui/ModuleHeader';
import { Card, PrimaryButton, ScreenContainer, ThemedInput } from '@/components/ui/Primitives';
import { computeCycleEstimate } from '@/database/repositories/menstrualRepository';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { FlowLevel, MenstrualMood } from '@/types';
import { toDateKey } from '@/utils/date';

const FLOW_OPTIONS: { id: FlowLevel; label: string; drops: number }[] = [
  { id: 'none', label: 'None', drops: 0 },
  { id: 'spotting', label: 'Spotting', drops: 1 },
  { id: 'light', label: 'Light', drops: 2 },
  { id: 'medium', label: 'Medium', drops: 3 },
  { id: 'heavy', label: 'Heavy', drops: 4 },
];

const SYMPTOM_OPTIONS: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'cramps', label: 'Cramps', icon: 'pulse-outline' },
  { id: 'fatigue', label: 'Fatigue', icon: 'battery-half-outline' },
  { id: 'bloating', label: 'Bloating', icon: 'water-outline' },
  { id: 'headache', label: 'Headache', icon: 'flash-outline' },
  { id: 'acne', label: 'Skin/Acne', icon: 'sparkles-outline' },
  { id: 'cravings', label: 'Cravings', icon: 'cafe-outline' },
  { id: 'backache', label: 'Backache', icon: 'body-outline' },
];

const MOOD_OPTIONS: { id: MenstrualMood; label: string; emoji: string }[] = [
  { id: 'calm', label: 'Calm', emoji: '🌿' },
  { id: 'happy', label: 'Happy', emoji: '☀️' },
  { id: 'tired', label: 'Tired', emoji: '🌙' },
  { id: 'irritable', label: 'Irritable', emoji: '⚡' },
  { id: 'anxious', label: 'Anxious', emoji: '💭' },
  { id: 'low', label: 'Low', emoji: '🌧️' },
];

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function MenstrualCalendarScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const menstrualCycles = useMyAIStore((s) => s.menstrualCycles);
  const menstrualLogs = useMyAIStore((s) => s.menstrualLogs);
  const saveCycle = useMyAIStore((s) => s.saveCycle);
  const removeCycle = useMyAIStore((s) => s.removeCycle);
  const saveMenstrualDay = useMyAIStore((s) => s.saveMenstrualDay);

  const todayKey = toDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const existingDayLog = useMemo(
    () => menstrualLogs.find((l) => l.dateKey === selectedDate) ?? null,
    [menstrualLogs, selectedDate]
  );

  const [flowLevel, setFlowLevel] = useState<FlowLevel>(existingDayLog?.flowLevel ?? 'none');
  const [painLevel, setPainLevel] = useState<number>(existingDayLog?.painLevel ?? 0);
  const [mood, setMood] = useState<MenstrualMood | null>(existingDayLog?.mood ?? null);
  const [symptoms, setSymptoms] = useState<string[]>(existingDayLog?.symptoms ?? []);
  const [notes, setNotes] = useState<string>(existingDayLog?.notes ?? '');
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const handleSelectDate = (dk: string) => {
    setSelectedDate(dk);
    setSavedNote(null);
    const log = menstrualLogs.find((l) => l.dateKey === dk);
    setFlowLevel(log?.flowLevel ?? 'none');
    setPainLevel(log?.painLevel ?? 0);
    setMood(log?.mood ?? null);
    setSymptoms(log?.symptoms ?? []);
    setNotes(log?.notes ?? '');
  };

  const activeCycle = useMemo(
    () => menstrualCycles.find((cyc) => !cyc.endDate) ?? null,
    [menstrualCycles]
  );

  const estimate = useMemo(
    () => computeCycleEstimate(menstrualCycles),
    [menstrualCycles]
  );

  // Build calendar grid cells
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = useMemo(
    () =>
      new Date(viewMonth.year, viewMonth.month, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [viewMonth]
  );

  const isPeriodDate = (dk: string): boolean => {
    for (const cyc of menstrualCycles) {
      if (dk >= cyc.startDate && (!cyc.endDate ? dk <= todayKey : dk <= cyc.endDate)) {
        return true;
      }
    }
    const log = menstrualLogs.find((l) => l.dateKey === dk);
    return Boolean(log && log.flowLevel !== 'none');
  };

  const hasSymptomOrNote = (dk: string): boolean => {
    const log = menstrualLogs.find((l) => l.dateKey === dk);
    return Boolean(log && (log.symptoms.length > 0 || log.mood || log.notes || log.painLevel > 0));
  };

  const handleOneTapStart = async () => {
    await saveCycle({ startDate: selectedDate });
    setSavedNote(`Period start recorded for ${selectedDate}.`);
  };

  const handleOneTapEnd = async () => {
    if (!activeCycle) return;
    await saveCycle({
      id: activeCycle.id,
      startDate: activeCycle.startDate,
      endDate: selectedDate >= activeCycle.startDate ? selectedDate : activeCycle.startDate,
    });
    setSavedNote(`Period end recorded for ${selectedDate}.`);
  };

  const handleSaveDayDetails = async () => {
    await saveMenstrualDay({
      dateKey: selectedDate,
      flowLevel,
      painLevel,
      mood,
      symptoms,
      notes: notes.trim() || null,
    });
    setSavedNote(`Saved details for ${selectedDate}.`);
  };

  const toggleSymptom = (id: string) => {
    setSymptoms((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Cycle & PCOS Journal"
        subtitle="Private on-device calendar • irregular cycles supported"
      />

      {/* One-Tap Period Actions */}
      <Card style={styles.card}>
        <View style={styles.oneTapRow}>
          <PrimaryButton
            label={activeCycle ? 'Start New Period' : 'Start Period'}
            onPress={() => {
              handleOneTapStart().catch(() => {});
            }}
            style={styles.flex1}
          />
          {activeCycle ? (
            <Pressable
              onPress={() => {
                handleOneTapEnd().catch(() => {});
              }}
              style={[styles.endBtn, { backgroundColor: c.cycleSoft, borderColor: c.cycle }]}
            >
              <Text style={[styles.endBtnText, { color: c.cycle }]}>End Period</Text>
            </Pressable>
          ) : null}
        </View>
        {estimate.estimatedNextStartDate ? (
          <Text style={[styles.estimateNote, { color: c.textSecondary }]}>
            Rough personal estimate: next window around {estimate.estimatedNextStartDate} –{' '}
            {estimate.estimatedNextWindowEnd ?? estimate.estimatedNextStartDate} (
            {estimate.isIrregular ? 'irregular pattern' : `avg ${estimate.averageCycleDays ?? '—'}d`}). Not for fertility or contraception.
          </Text>
        ) : (
          <Text style={[styles.estimateNote, { color: c.textMuted }]}>
            Private & stored only on your phone. Estimates appear after 2+ cycles.
          </Text>
        )}
      </Card>

      {/* Interactive Monthly Calendar */}
      <Card style={styles.card}>
        <View style={styles.calHeader}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <Text style={[styles.monthTitle, { color: c.text }]}>{monthLabel}</Text>
          <Pressable onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={c.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((w, idx) => (
            <Text key={`${w}-${idx}`} style={[styles.weekCell, { color: c.textMuted }]}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarCells.map((dk, idx) => {
            if (!dk) return <View key={`empty-${idx}`} style={styles.dayCell} />;
            const selected = dk === selectedDate;
            const period = isPeriodDate(dk);
            const hasLog = hasSymptomOrNote(dk);
            const dayNum = Number(dk.split('-')[2]);

            return (
              <Pressable
                key={dk}
                onPress={() => handleSelectDate(dk)}
                style={[
                  styles.dayCell,
                  period && { backgroundColor: c.cycleSoft },
                  selected && { borderColor: c.primary, borderWidth: 2 },
                ]}
              >
                <Text
                  style={[
                    styles.dayNum,
                    { color: period ? c.cycle : c.text },
                    dk === todayKey && { fontWeight: '900', textDecorationLine: 'underline' },
                  ]}
                >
                  {dayNum}
                </Text>
                {hasLog ? <View style={[styles.dot, { backgroundColor: c.primary }]} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Selected Day Visual Details */}
      <Card style={styles.card}>
        <DateTimePickerField
          label="Selected Date"
          mode="date"
          value={selectedDate}
          onChange={handleSelectDate}
        />

        <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Flow (optional)</Text>
        <View style={styles.chipWrap}>
          {FLOW_OPTIONS.map((opt) => {
            const active = flowLevel === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setFlowLevel(opt.id)}
                style={[
                  styles.visualChip,
                  {
                    backgroundColor: active ? c.cycleSoft : c.surfaceTint,
                    borderColor: active ? c.cycle : c.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? c.cycle : c.text }]}>
                  {opt.drops > 0 ? '💧'.repeat(opt.drops) + ' ' : ''}
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Symptoms</Text>
        <View style={styles.chipWrap}>
          {SYMPTOM_OPTIONS.map((sym) => {
            const active = symptoms.includes(sym.id);
            return (
              <Pressable
                key={sym.id}
                onPress={() => toggleSymptom(sym.id)}
                style={[
                  styles.visualChip,
                  {
                    backgroundColor: active ? c.primarySoft : c.surfaceTint,
                    borderColor: active ? c.primary : c.borderSubtle,
                  },
                ]}
              >
                <Ionicons
                  name={sym.icon}
                  size={14}
                  color={active ? c.primary : c.textSecondary}
                />
                <Text style={[styles.chipText, { color: active ? c.primary : c.text }]}>
                  {sym.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>Mood</Text>
        <View style={styles.chipWrap}>
          {MOOD_OPTIONS.map((m) => {
            const active = mood === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setMood(active ? null : m.id)}
                style={[
                  styles.visualChip,
                  {
                    backgroundColor: active ? c.secondarySoft : c.surfaceTint,
                    borderColor: active ? c.secondary : c.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: c.text }]}>
                  {m.emoji} {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: c.textSecondary }]}>
          Pain Level ({painLevel}/5)
        </Text>
        <View style={styles.painRow}>
          {[0, 1, 2, 3, 4, 5].map((lvl) => (
            <Pressable
              key={lvl}
              onPress={() => setPainLevel(lvl)}
              style={[
                styles.painDot,
                {
                  backgroundColor: painLevel === lvl ? c.cycle : c.surfaceTint,
                  borderColor: painLevel === lvl ? c.cycle : c.border,
                },
              ]}
            >
              <Text style={{ color: painLevel === lvl ? '#FFF' : c.text, fontWeight: '800' }}>
                {lvl}
              </Text>
            </Pressable>
          ))}
        </View>

        <ThemedInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional personal notes..."
        />

        {savedNote ? (
          <Text style={[styles.savedNote, { color: c.success }]}>✓ {savedNote}</Text>
        ) : null}

        <PrimaryButton
          label="Save Day Entry"
          onPress={() => {
            handleSaveDayDetails().catch(() => {});
          }}
        />
      </Card>

      {/* Previous Cycle History */}
      {menstrualCycles.length > 0 ? (
        <Card style={styles.card}>
          <Text style={[styles.monthTitle, { color: c.text }]}>Cycle History</Text>
          {menstrualCycles.slice(0, 8).map((cyc) => (
            <View
              key={cyc.id}
              style={[styles.historyRow, { borderBottomColor: c.borderSubtle }]}
            >
              <View style={styles.flex1}>
                <Text style={[styles.chipText, { color: c.text }]}>
                  {cyc.startDate} → {cyc.endDate ?? 'Ongoing'}
                </Text>
                {cyc.cycleLengthDays ? (
                  <Text style={[styles.estimateNote, { color: c.textMuted }]}>
                    Cycle length: {cyc.cycleLengthDays} days
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => {
                  removeCycle(cyc.id).catch(() => {});
                }}
              >
                <Ionicons name="trash-outline" size={18} color={c.danger} />
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    marginBottom: 14,
  },
  oneTapRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  endBtn: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  endBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  estimateNote: {
    fontSize: 12,
    lineHeight: 17,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    padding: 6,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  dayNum: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  visualChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  painRow: {
    flexDirection: 'row',
    gap: 8,
  },
  painDot: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  savedNote: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
});
