import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MENSTRUAL_SYMPTOM_OPTIONS } from '@/constants/defaults';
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
import { computeCycleEstimate } from '@/database/repositories/menstrualRepository';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { FlowLevel, MenstrualMood } from '@/types';
import { toDateKey } from '@/utils/date';

const FLOW_OPTIONS: { key: FlowLevel; label: string }[] = [
  { key: 'none', label: 'None' },
  { key: 'spotting', label: 'Spotting' },
  { key: 'light', label: 'Light' },
  { key: 'medium', label: 'Medium' },
  { key: 'heavy', label: 'Heavy' },
];

const MOOD_OPTIONS: MenstrualMood[] = [
  'calm',
  'happy',
  'tired',
  'irritable',
  'anxious',
  'low',
];

export default function MenstrualJournalScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const menstrualCycles = useMyAIStore((s) => s.menstrualCycles);
  const menstrualLogs = useMyAIStore((s) => s.menstrualLogs);
  const saveCycle = useMyAIStore((s) => s.saveCycle);
  const removeCycle = useMyAIStore((s) => s.removeCycle);
  const saveMenstrualDay = useMyAIStore((s) => s.saveMenstrualDay);

  const [cycleStart, setCycleStart] = useState(toDateKey());
  const [cycleEnd, setCycleEnd] = useState('');
  const [cycleNotes, setCycleNotes] = useState('');

  const [logDate, setLogDate] = useState(toDateKey());
  const [flowLevel, setFlowLevel] = useState<FlowLevel>('none');
  const [painLevel, setPainLevel] = useState(0);
  const [mood, setMood] = useState<MenstrualMood | null>('calm');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [dailyNotes, setDailyNotes] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const estimate = useMemo(
    () => computeCycleEstimate(menstrualCycles),
    [menstrualCycles]
  );

  const toggleSymptom = (s: string) => {
    setSymptoms((prev) =>
      prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]
    );
  };

  const handleSaveCycle = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cycleStart.trim())) return;
    await saveCycle({
      startDate: cycleStart.trim(),
      endDate: cycleEnd.trim() || null,
      notes: cycleNotes.trim() || null,
    });
    setCycleNotes('');
    setSavedMsg('Cycle dates saved privately on this device.');
  };

  const handleSaveDaily = async () => {
    await saveMenstrualDay({
      dateKey: logDate.trim() || toDateKey(),
      flowLevel,
      painLevel,
      mood,
      symptoms,
      notes: dailyNotes,
    });
    setDailyNotes('');
    setSavedMsg('Daily symptoms & notes saved.');
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Cycle & PCOS Journal"
        subtitle="100% private local storage — never shared externally"
      />

      <Card>
        <Text style={[styles.disclaimer, { color: c.textSecondary }]}>
          Important: MyAI supports irregular cycles and personal PCOS journaling. Any cycle window shown is a rough personal estimate only — never a medical diagnosis, clinical test, or reliable fertility/contraception indicator.
        </Text>
      </Card>

      {savedMsg ? (
        <View style={[styles.banner, { backgroundColor: c.cycleSoft, borderColor: c.cycle }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>{savedMsg}</Text>
        </View>
      ) : null}

      <Card elevated>
        <SectionTitle
          title="Personal Cycle Overview (Estimate)"
          subtitle={
            estimate.isIrregular
              ? 'Your logged intervals vary — showing a wide estimated range'
              : 'Based only on your recorded start dates'
          }
        />
        {estimate.averageCycleDays === null ? (
          <Text style={[styles.emptyHint, { color: c.textSecondary }]}>
            Log at least two cycle start dates to view your personal average and range.
          </Text>
        ) : (
          <View style={styles.estimateBox}>
            <Text style={[styles.estLine, { color: c.text }]}>
              Average logged cycle: ~{estimate.averageCycleDays} days (range{' '}
              {estimate.shortestCycleDays}–{estimate.longestCycleDays} days)
            </Text>
            {estimate.estimatedNextStartDate && (
              <Text style={[styles.estLine, { color: c.cycle }]}>
                Estimated next window: {estimate.estimatedNextStartDate} to{' '}
                {estimate.estimatedNextWindowEnd} (estimate only)
              </Text>
            )}
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle title="Log Period Dates" subtitle="YYYY-MM-DD format" />
        <View style={styles.formGap}>
          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Start Date"
                value={cycleStart}
                onChangeText={setCycleStart}
                placeholder="2026-12-17"
              />
            </View>
            <View style={styles.flexOne}>
              <ThemedInput
                label="End Date (optional)"
                value={cycleEnd}
                onChangeText={setCycleEnd}
                placeholder="2026-12-22"
              />
            </View>
          </View>
          <ThemedInput
            label="Personal Observations / Notes"
            value={cycleNotes}
            onChangeText={setCycleNotes}
          />
          <PrimaryButton label="Save Period Dates" onPress={handleSaveCycle} />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Daily Flow, Pain & Symptoms" />
        <View style={styles.formGap}>
          <ThemedInput label="Date (YYYY-MM-DD)" value={logDate} onChangeText={setLogDate} />
          <Text style={[styles.lbl, { color: c.text }]}>Flow</Text>
          <View style={styles.chipRow}>
            {FLOW_OPTIONS.map((f) => (
              <Chip
                key={f.key}
                label={f.label}
                selected={flowLevel === f.key}
                tintColor={c.cycle}
                onPress={() => setFlowLevel(f.key)}
              />
            ))}
          </View>

          <Text style={[styles.lbl, { color: c.text }]}>Pain Level (0–5)</Text>
          <View style={styles.chipRow}>
            {[0, 1, 2, 3, 4, 5].map((p) => (
              <Chip
                key={p}
                label={String(p)}
                selected={painLevel === p}
                tintColor={c.cycle}
                onPress={() => setPainLevel(p)}
              />
            ))}
          </View>

          <Text style={[styles.lbl, { color: c.text }]}>Mood</Text>
          <View style={styles.chipRow}>
            {MOOD_OPTIONS.map((m) => (
              <Chip
                key={m}
                label={m}
                selected={mood === m}
                tintColor={c.cycle}
                onPress={() => setMood(m)}
              />
            ))}
          </View>

          <Text style={[styles.lbl, { color: c.text }]}>Symptoms</Text>
          <View style={styles.chipRow}>
            {MENSTRUAL_SYMPTOM_OPTIONS.map((sym) => (
              <Chip
                key={sym}
                label={sym.replace('_', ' ')}
                selected={symptoms.includes(sym)}
                tintColor={c.cycle}
                onPress={() => toggleSymptom(sym)}
              />
            ))}
          </View>

          <ThemedInput
            label="Personal Notes"
            value={dailyNotes}
            onChangeText={setDailyNotes}
          />
          <PrimaryButton label="Save Daily Journal" onPress={handleSaveDaily} />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Cycle & Symptom History" />
        {menstrualCycles.length === 0 && menstrualLogs.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No entries yet"
              message="Your personal cycle and PCOS symptom logs will appear here."
            />
          </View>
        ) : (
          <View style={styles.formGap}>
            {menstrualCycles.map((cy) => (
              <View
                key={`cy-${cy.id}`}
                style={[styles.histRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.histTitle, { color: c.text }]}>
                    Period: {cy.startDate}
                    {cy.endDate ? ` → ${cy.endDate}` : ' (ongoing)'}
                  </Text>
                  <Text style={[styles.histSub, { color: c.textSecondary }]}>
                    {cy.cycleLengthDays ? `Gap from prior cycle: ${cy.cycleLengthDays} days` : 'First recorded cycle'}
                    {cy.notes ? ` • ${cy.notes}` : ''}
                  </Text>
                </View>
                <Pressable onPress={() => removeCycle(cy.id)}>
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                </Pressable>
              </View>
            ))}

            {menstrualLogs.slice(0, 10).map((dl) => (
              <View
                key={`dl-${dl.id}`}
                style={[styles.histRow, { backgroundColor: c.surfaceElevated }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.histTitle, { color: c.text }]}>
                    {dl.dateKey} • Flow: {dl.flowLevel} • Pain: {dl.painLevel}/5
                  </Text>
                  <Text style={[styles.histSub, { color: c.textSecondary }]}>
                    {dl.mood ? `Mood: ${dl.mood}` : ''}
                    {dl.symptoms.length > 0 ? ` • ${dl.symptoms.join(', ')}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
  },
  banner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyHint: {
    marginTop: 8,
    fontSize: 13,
  },
  estimateBox: {
    marginTop: 10,
    gap: 4,
  },
  estLine: {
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
  flexOne: {
    flex: 1,
  },
  lbl: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
