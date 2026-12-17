import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { TrendLineChart } from '@/components/charts/SvgCharts';
import { ModuleHeader } from '@/components/ui/ModuleHeader';
import {
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { calculateWeightProgress } from '@/utils/calculations';
import { formatShortDate } from '@/utils/date';

export default function WeightJourneyScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const logWeight = useMyAIStore((s) => s.logWeight);
  const removeWeight = useMyAIStore((s) => s.removeWeight);
  const updateProfile = useMyAIStore((s) => s.updateProfile);

  const [weightInput, setWeightInput] = useState(
    String(profile?.currentWeightKg ?? 106)
  );
  const [waistInput, setWaistInput] = useState('');
  const [hipInput, setHipInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);

  const [startKg, setStartKg] = useState(String(profile?.startingWeightKg ?? 106));
  const [m1Kg, setM1Kg] = useState(String(profile?.firstMilestoneKg ?? 80));
  const [m2Kg, setM2Kg] = useState(String(profile?.secondMilestoneKg ?? 65));
  const [maintMode, setMaintMode] = useState(profile?.maintenanceMode ?? false);

  const summary = useMemo(() => {
    if (!profile) return null;
    return calculateWeightProgress({
      startingWeightKg: profile.startingWeightKg,
      currentWeightKg: profile.currentWeightKg,
      firstMilestoneKg: profile.firstMilestoneKg,
      secondMilestoneKg: profile.secondMilestoneKg,
      goalWeightKg: profile.goalWeightKg,
      logs: weightLogs,
    });
  }, [profile, weightLogs]);

  if (!profile || !summary) return null;

  const chartPoints = [...weightLogs]
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-14)
    .map((w) => ({
      label: formatShortDate(w.dateKey).split(' ')[0] ?? w.dateKey.slice(8),
      value: w.weightKg,
    }));

  const handleAddWeight = async () => {
    const wt = Number.parseFloat(weightInput);
    if (!Number.isFinite(wt) || wt <= 15) return;
    await logWeight({
      weightKg: wt,
      waistCm: waistInput ? Number.parseFloat(waistInput) || null : null,
      hipCm: hipInput ? Number.parseFloat(hipInput) || null : null,
      notes: notesInput,
    });
    setWaistInput('');
    setHipInput('');
    setNotesInput('');
  };

  const handleSaveMilestones = async () => {
    await updateProfile({
      startingWeightKg: Number.parseFloat(startKg) || 106,
      firstMilestoneKg: Number.parseFloat(m1Kg) || 80,
      secondMilestoneKg: Number.parseFloat(m2Kg) || 65,
      goalWeightKg: Number.parseFloat(m2Kg) || 65,
      maintenanceMode: maintMode,
    });
    setMilestoneModalOpen(false);
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Weight Journey"
        subtitle="Gradual trends without deadlines or judgment"
        rightNode={
          <PrimaryButton
            label="Milestones"
            compact
            variant="secondary"
            onPress={() => setMilestoneModalOpen(true)}
          />
        }
      />

      {/* Milestone Path Visualization */}
      <Card elevated>
        <SectionTitle
          title={
            summary.inMaintenanceRange || profile.maintenanceMode
              ? 'Maintenance Mode'
              : `Next Milestone: ${summary.activeTargetKg} kg`
          }
          subtitle="Natural daily fluctuations are normal — focus on the gentle trend."
        />

        <View style={styles.pathRow}>
          {[
            { label: 'Start', kg: summary.startingWeightKg, done: true },
            {
              label: 'Milestone 1',
              kg: summary.firstMilestoneKg,
              done: summary.reachedFirstMilestone,
            },
            {
              label: 'Milestone 2',
              kg: summary.secondMilestoneKg,
              done: summary.reachedSecondMilestone,
            },
          ].map((node, idx) => (
            <React.Fragment key={node.label}>
              <View style={styles.nodeCol}>
                <View
                  style={[
                    styles.nodeCircle,
                    {
                      backgroundColor: node.done ? c.primary : c.surfaceElevated,
                      borderColor: node.done ? c.primary : c.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={node.done ? 'checkmark' : 'flag-outline'}
                    size={14}
                    color={node.done ? c.primaryText : c.textMuted}
                  />
                </View>
                <Text style={[styles.nodeKg, { color: c.text }]}>{node.kg} kg</Text>
                <Text style={[styles.nodeLbl, { color: c.textMuted }]}>{node.label}</Text>
              </View>
              {idx < 2 && <View style={[styles.pathLine, { backgroundColor: c.border }]} />}
            </React.Fragment>
          ))}
        </View>

        <View style={styles.statsSplit}>
          <View style={[styles.statBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.statNum, { color: c.text }]}>
              {summary.currentWeightKg} kg
            </Text>
            <Text style={[styles.statLbl, { color: c.textSecondary }]}>Current</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.statNum, { color: c.text }]}>
              {summary.weeklyDeltaKg !== null
                ? `${summary.weeklyDeltaKg > 0 ? '+' : ''}${summary.weeklyDeltaKg} kg`
                : '—'}
            </Text>
            <Text style={[styles.statLbl, { color: c.textSecondary }]}>Weekly trend</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.statNum, { color: c.text }]}>
              {summary.monthlyDeltaKg !== null
                ? `${summary.monthlyDeltaKg > 0 ? '+' : ''}${summary.monthlyDeltaKg} kg`
                : '—'}
            </Text>
            <Text style={[styles.statLbl, { color: c.textSecondary }]}>Monthly trend</Text>
          </View>
        </View>
      </Card>

      {chartPoints.length > 0 && (
        <Card>
          <SectionTitle title="Progress Trend" subtitle="Recent weight check-ins" />
          <View style={styles.chartWrap}>
            <TrendLineChart points={chartPoints} lineColor={c.primary} />
          </View>
        </Card>
      )}

      {/* Log Weight Entry */}
      <Card>
        <SectionTitle title="Log Weight Check-in" subtitle="Optional measurements & notes" />
        <View style={styles.formGap}>
          <ThemedInput
            label="Weight (kg)"
            keyboardType="decimal-pad"
            value={weightInput}
            onChangeText={setWeightInput}
          />
          <View style={styles.twoCol}>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Waist (cm, optional)"
                keyboardType="decimal-pad"
                value={waistInput}
                onChangeText={setWaistInput}
              />
            </View>
            <View style={styles.flexOne}>
              <ThemedInput
                label="Hip (cm, optional)"
                keyboardType="decimal-pad"
                value={hipInput}
                onChangeText={setHipInput}
              />
            </View>
          </View>
          <ThemedInput
            label="Personal Note (optional)"
            placeholder="e.g. feeling rested today"
            value={notesInput}
            onChangeText={setNotesInput}
          />
          <PrimaryButton label="Save Weight Entry" onPress={handleAddWeight} />
        </View>
      </Card>

      {/* Weight History */}
      <Card>
        <SectionTitle title="History" subtitle={`${weightLogs.length} check-ins`} />
        {weightLogs.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No entries logged yet"
              message="Log whenever it feels comfortable — weekly or daily."
            />
          </View>
        ) : (
          <View style={styles.historyList}>
            {weightLogs.map((w) => (
              <View
                key={w.id}
                style={[styles.historyRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.histKg, { color: c.text }]}>
                    {w.weightKg} kg • {w.dateKey}
                  </Text>
                  {(w.waistCm || w.hipCm || w.notes) && (
                    <Text style={[styles.histSub, { color: c.textSecondary }]}>
                      {[
                        w.waistCm ? `Waist ${w.waistCm}cm` : null,
                        w.hipCm ? `Hip ${w.hipCm}cm` : null,
                        w.notes,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  )}
                </View>
                <Pressable onPress={() => removeWeight(w.id)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Modal
        visible={milestoneModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMilestoneModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Edit Milestones</Text>
            <ThemedInput
              label="Starting Weight (kg)"
              keyboardType="decimal-pad"
              value={startKg}
              onChangeText={setStartKg}
            />
            <ThemedInput
              label="First Milestone (kg)"
              keyboardType="decimal-pad"
              value={m1Kg}
              onChangeText={setM1Kg}
            />
            <ThemedInput
              label="Second Milestone / Maintenance Goal (kg)"
              keyboardType="decimal-pad"
              value={m2Kg}
              onChangeText={setM2Kg}
            />
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>Maintenance Mode</Text>
              <Switch value={maintMode} onValueChange={setMaintMode} />
            </View>
            <View style={styles.twoCol}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setMilestoneModalOpen(false)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Save"
                onPress={handleSaveMilestones}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  nodeCol: {
    alignItems: 'center',
    gap: 3,
  },
  nodeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeKg: {
    fontSize: 13,
    fontWeight: '800',
  },
  nodeLbl: {
    fontSize: 10,
  },
  pathLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 6,
    marginBottom: 22,
  },
  statsSplit: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 15,
    fontWeight: '800',
  },
  statLbl: {
    fontSize: 11,
    marginTop: 2,
  },
  chartWrap: {
    marginTop: 10,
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
  spacer: {
    marginTop: 10,
  },
  historyList: {
    gap: 8,
    marginTop: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  histKg: {
    fontSize: 14,
    fontWeight: '700',
  },
  histSub: {
    fontSize: 12,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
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
});
