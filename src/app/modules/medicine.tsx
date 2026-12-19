import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { EXAMPLE_MEDICINE_SLOTS } from '@/constants/defaults';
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
import {
  getNotificationDiagnosticSnapshot,
  rescheduleAllNotifications,
} from '@/notifications/notificationEngine';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { MedicineTimingLabel } from '@/types';
import { formatDisplayTime, toDateKey } from '@/utils/date';

const TIMING_OPTIONS: { key: MedicineTimingLabel; label: string }[] = [
  { key: 'before_food', label: 'Before food' },
  { key: 'after_food', label: 'After food' },
  { key: 'empty_stomach', label: 'Empty stomach' },
  { key: 'bedtime', label: 'Bedtime' },
  { key: 'custom', label: 'Custom' },
];

export default function MedicineTrackerScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const allMedicines = useMyAIStore((s) => s.allMedicines);
  const medicineHistory = useMyAIStore((s) => s.medicineHistory);

  const addMedicineSchedule = useMyAIStore((s) => s.addMedicineSchedule);
  const editMedicineSchedule = useMyAIStore((s) => s.editMedicineSchedule);
  const removeMedicineSchedule = useMyAIStore((s) => s.removeMedicineSchedule);
  const actOnMedicine = useMyAIStore((s) => s.actOnMedicine);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMedId, setEditingMedId] = useState<number | null>(null);
  const [medName, setMedName] = useState('');
  const [dosageLabel, setDosageLabel] = useState('');
  const [scheduleTime, setScheduleTime] = useState('09:10');
  const [timingLabel, setTimingLabel] = useState<MedicineTimingLabel>('after_food');
  const [instructions, setInstructions] = useState('');
  const [isFollowup, setIsFollowup] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [diagSnapshot, setDiagSnapshot] = useState<Awaited<
    ReturnType<typeof getNotificationDiagnosticSnapshot>
  > | null>(null);

  useEffect(() => {
    if (diagOpen) {
      getNotificationDiagnosticSnapshot()
        .then(setDiagSnapshot)
        .catch(() => {});
    }
  }, [diagOpen, medicinesToday]);

  const t = getTranslations(profile?.language ?? 'tanglish');

  const openAddModal = (preset?: (typeof EXAMPLE_MEDICINE_SLOTS)[number]) => {
    setEditingMedId(null);
    setMedName('');
    setDosageLabel('');
    setScheduleTime(preset?.time ?? '09:10');
    setTimingLabel(preset?.timingLabel ?? 'after_food');
    setInstructions('');
    setIsFollowup(preset?.isFollowup ?? false);
    setModalOpen(true);
  };

  const handleSaveMed = async () => {
    if (!medName.trim()) return;
    if (editingMedId) {
      await editMedicineSchedule(editingMedId, {
        name: medName,
        dosageLabel,
        scheduleTime,
        timingLabel,
        instructions,
        isFollowup,
      });
    } else {
      await addMedicineSchedule({
        name: medName,
        dosageLabel,
        scheduleTime,
        timingLabel,
        frequency: 'daily',
        activeDays: [0, 1, 2, 3, 4, 5, 6],
        startDate: toDateKey(),
        instructions,
        isFollowup,
      });
    }
    setModalOpen(false);
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Medicine Reminders"
        subtitle={t.prompts.medicineCheck}
        rightNode={<PrimaryButton label="+ Add" compact onPress={() => openAddModal()} />}
      />

      <Card>
        <Text style={[styles.safetyNote, { color: c.textSecondary }]}>
          Safety reminder: Configure medicines only per your healthcare provider&apos;s instructions. MyAI never marks a medicine taken automatically when a reminder fires, and never recommends doubling a missed dose.
        </Text>
      </Card>

      {/* Today's Checklist */}
      <Card elevated>
        <SectionTitle
          title="Today's Medicine Checklist"
          subtitle={`${medicinesToday.filter((m) => m.effectiveStatus === 'taken').length}/${medicinesToday.length} marked taken`}
        />

        {medicinesToday.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No medicines configured yet"
              message="Add your prescribed schedule slots below whenever you are ready."
            />
          </View>
        ) : (
          <View style={styles.listGap}>
            {medicinesToday.map((med) => (
              <View
                key={med.id}
                style={[styles.medCard, { backgroundColor: c.backgroundSecondary, borderColor: c.borderSubtle }]}
              >
                <View style={styles.medTopRow}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.medName, { color: c.text }]}>
                      {med.name}
                      {med.isFollowup ? ' (Follow-up)' : ''}
                    </Text>
                    <Text style={[styles.medMeta, { color: c.textSecondary }]}>
                      {formatDisplayTime(med.scheduleTime)} • {med.timingLabel.replace('_', ' ')}
                      {med.dosageLabel ? ` • ${med.dosageLabel}` : ''}
                    </Text>
                    {med.instructions ? (
                      <Text style={[styles.medInst, { color: c.textMuted }]}>
                        {med.instructions}
                      </Text>
                    ) : null}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: c.medicineSoft }]}>
                    <Text style={[styles.statusText, { color: c.medicine }]}>
                      {med.effectiveStatus.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <PrimaryButton
                    label="Taken"
                    compact
                    variant={med.effectiveStatus === 'taken' ? 'primary' : 'secondary'}
                    onPress={() => actOnMedicine(med.id, 'taken')}
                    style={styles.flexOne}
                  />
                  <PrimaryButton
                    label="Snooze 15m"
                    compact
                    variant="ghost"
                    onPress={() => actOnMedicine(med.id, 'snoozed')}
                    style={styles.flexOne}
                  />
                  <PrimaryButton
                    label="Skip"
                    compact
                    variant="ghost"
                    onPress={() => actOnMedicine(med.id, 'skipped')}
                    style={styles.flexOne}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* Optional Slot Templates */}
      <Card>
        <SectionTitle
          title="Quick Slot Helpers"
          subtitle="Optional time templates (including afternoon follow-up)"
        />
        <View style={styles.chipRow}>
          {EXAMPLE_MEDICINE_SLOTS.map((slot) => (
            <Chip
              key={slot.label}
              label={`${slot.label} (${formatDisplayTime(slot.time)})`}
              onPress={() => openAddModal(slot)}
            />
          ))}
        </View>
      </Card>

      {/* Configured Medicines Management */}
      {allMedicines.length > 0 && (
        <Card>
          <SectionTitle title="Configured Schedules" subtitle="Edit, pause, or delete" />
          <View style={styles.listGap}>
            {allMedicines.map((med) => (
              <View
                key={med.id}
                style={[styles.cfgRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.medName, { color: c.text }]}>{med.name}</Text>
                  <Text style={[styles.medMeta, { color: c.textSecondary }]}>
                    {formatDisplayTime(med.scheduleTime)} • {med.timingLabel.replace('_', ' ')}
                  </Text>
                </View>
                <Switch
                  value={med.isActive}
                  onValueChange={(val) => editMedicineSchedule(med.id, { isActive: val })}
                />
                <Pressable
                  onPress={() => {
                    setEditingMedId(med.id);
                    setMedName(med.name);
                    setDosageLabel(med.dosageLabel ?? '');
                    setScheduleTime(med.scheduleTime);
                    setTimingLabel(med.timingLabel);
                    setInstructions(med.instructions ?? '');
                    setIsFollowup(med.isFollowup);
                    setModalOpen(true);
                  }}
                >
                  <Ionicons name="create-outline" size={18} color={c.primary} />
                </Pressable>
                <Pressable onPress={() => removeMedicineSchedule(med.id)}>
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* History */}
      {medicineHistory.length > 0 && (
        <Card>
          <SectionTitle title="Recent Medicine History" />
          <View style={styles.listGap}>
            {medicineHistory.slice(0, 12).map((h) => (
              <Text key={h.id} style={[styles.histLine, { color: c.textSecondary }]}>
                {h.dateKey} • {h.medicineName} ({formatDisplayTime(h.scheduledTime)}) →{' '}
                {h.status.toUpperCase()}
              </Text>
            ))}
          </View>
        </Card>
      )}

      {/* Notification Diagnostics */}
      <Card>
        <Pressable
          onPress={() => setDiagOpen((prev) => !prev)}
          style={styles.switchRow}
        >
          <SectionTitle title="Notification Diagnostics" />
          <Ionicons
            name={diagOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={c.textMuted}
          />
        </Pressable>
        {diagOpen && diagSnapshot ? (
          <View style={styles.listGap}>
            <Text style={[styles.safetyNote, { color: c.text }]}>
              Permission: {diagSnapshot.permissions.granted ? 'Granted ✓' : diagSnapshot.permissions.status} • Live scheduled: {diagSnapshot.scheduledCount}
            </Text>
            <Text style={[styles.safetyNote, { color: c.textMuted }]}>
              Android Doze & OEM battery savers can delay background alarms. Taking or skipping a dose cancels only that day&apos;s pending notification.
            </Text>
            <PrimaryButton
              label="Re-sync All Schedules"
              variant="secondary"
              onPress={() => {
                rescheduleAllNotifications()
                  .then(() => getNotificationDiagnosticSnapshot())
                  .then(setDiagSnapshot)
                  .catch(() => {});
              }}
            />
            {diagSnapshot.scheduledItems.slice(0, 6).map((s: { identifier: string; channelKey: string; title: string }) => (
              <Text key={s.identifier} style={[styles.histLine, { color: c.textSecondary }]}>
                • [{s.channelKey}] {s.identifier}
              </Text>
            ))}
          </View>
        ) : null}
      </Card>

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>
              {editingMedId ? 'Edit Medicine' : 'Add Medicine Schedule'}
            </Text>
            <ThemedInput
              label="Medicine Name"
              value={medName}
              onChangeText={setMedName}
              placeholder="Enter medicine name per your prescription"
            />
            <ThemedInput
              label="Dosage / Label (optional)"
              value={dosageLabel}
              onChangeText={setDosageLabel}
              placeholder="e.g. as prescribed"
            />
            <DateTimePickerField
              label="Scheduled Time"
              mode="time"
              value={scheduleTime}
              onChange={setScheduleTime}
            />
            <View style={styles.chipRow}>
              {TIMING_OPTIONS.map((opt) => (
                <Chip
                  key={opt.key}
                  label={opt.label}
                  selected={timingLabel === opt.key}
                  onPress={() => setTimingLabel(opt.key)}
                />
              ))}
            </View>
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                Mark as Follow-up Reminder (e.g. afternoon check)
              </Text>
              <Switch value={isFollowup} onValueChange={setIsFollowup} />
            </View>
            <ThemedInput
              label="Custom Instructions (optional)"
              value={instructions}
              onChangeText={setInstructions}
            />
            <View style={styles.actionRow}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setModalOpen(false)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Save"
                onPress={handleSaveMed}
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
  safetyNote: {
    fontSize: 12,
    lineHeight: 18,
  },
  spacer: {
    marginTop: 10,
  },
  listGap: {
    gap: 10,
    marginTop: 10,
  },
  medCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  medTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  medName: {
    fontSize: 15,
    fontWeight: '700',
  },
  medMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  medInst: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  cfgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  histLine: {
    fontSize: 13,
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
    gap: 8,
  },
  switchLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
});
