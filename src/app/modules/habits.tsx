import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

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
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';

export default function HabitsTrackerScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const toggleHabit = useMyAIStore((s) => s.toggleHabit);
  const addHabit = useMyAIStore((s) => s.addHabit);
  const editHabit = useMyAIStore((s) => s.editHabit);
  const removeHabit = useMyAIStore((s) => s.removeHabit);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [titleTanglish, setTitleTanglish] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [reminderTime, setReminderTime] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setTitleTanglish('');
    setFrequency('daily');
    setReminderTime('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    if (editingId) {
      await editHabit(editingId, {
        title,
        titleTanglish: titleTanglish || null,
        frequency,
        reminderTime: reminderTime.trim() || null,
      });
    } else {
      await addHabit({
        title,
        titleTanglish: titleTanglish || null,
        frequency,
        targetDays: [0, 1, 2, 3, 4, 5, 6],
        reminderTime: reminderTime.trim() || null,
      });
    }
    setModalOpen(false);
  };

  const doneCount = habitsToday.filter((h) => h.completedToday).length;

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Habits & Routines"
        subtitle="Consistency over perfection — missed days never erase progress"
        rightNode={<PrimaryButton label="+ Habit" compact onPress={openCreate} />}
      />

      <Card elevated>
        <SectionTitle
          title={`Today's Rhythm (${doneCount}/${habitsToday.length})`}
          subtitle="Flexible weekly count keeps every completed day"
        />
        {habitsToday.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState title="No habits yet" message="Tap + Habit to add a gentle daily routine." />
          </View>
        ) : (
          <View style={styles.listGap}>
            {habitsToday.map((h) => {
              const displayTitle =
                profile?.language === 'tanglish' && h.titleTanglish ? h.titleTanglish : h.title;
              return (
                <Pressable
                  key={h.id}
                  onPress={() => toggleHabit(h.id)}
                  style={[
                    styles.habitRow,
                    {
                      backgroundColor: h.completedToday ? c.primarySoft : c.backgroundSecondary,
                      borderColor: h.completedToday ? c.primary : c.borderSubtle,
                    },
                  ]}
                >
                  <Ionicons
                    name={h.completedToday ? 'checkmark-circle' : 'ellipse-outline'}
                    size={22}
                    color={h.completedToday ? c.primary : c.textMuted}
                  />
                  <View style={styles.flexOne}>
                    <Text style={[styles.habitTitle, { color: c.text }]}>{displayTitle}</Text>
                    <Text style={[styles.habitMeta, { color: c.textSecondary }]}>
                      {h.frequency} • {h.weeklyCount}/7 this week • {h.totalCompleted} total days
                    </Text>
                  </View>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setEditingId(h.id);
                      setTitle(h.title);
                      setTitleTanglish(h.titleTanglish ?? '');
                      setFrequency(h.frequency);
                      setReminderTime(h.reminderTime ?? '');
                      setModalOpen(true);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="create-outline" size={18} color={c.primary} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      removeHabit(h.id);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color={c.danger} />
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        )}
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
              {editingId ? 'Edit Habit' : 'New Habit'}
            </Text>
            <ThemedInput
              label="Habit Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Read 10 pages"
            />
            <ThemedInput
              label="Tanglish Title (optional)"
              value={titleTanglish}
              onChangeText={setTitleTanglish}
            />
            <View style={styles.chipRow}>
              <Chip
                label="Daily"
                selected={frequency === 'daily'}
                onPress={() => setFrequency('daily')}
              />
              <Chip
                label="Weekly"
                selected={frequency === 'weekly'}
                onPress={() => setFrequency('weekly')}
              />
            </View>
            <ThemedInput
              label="Reminder Time (optional HH:mm)"
              value={reminderTime}
              onChangeText={setReminderTime}
              placeholder="20:00"
            />
            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setModalOpen(false)}
                style={styles.flexOne}
              />
              <PrimaryButton label="Save" onPress={handleSave} style={styles.flexOne} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  spacer: {
    marginTop: 10,
  },
  listGap: {
    gap: 10,
    marginTop: 12,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  flexOne: {
    flex: 1,
  },
  habitTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  habitMeta: {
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
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
  },
});
