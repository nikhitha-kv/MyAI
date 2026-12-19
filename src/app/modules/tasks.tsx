import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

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
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { TaskCategory, TaskItem, TaskPriority, TaskRecurrence } from '@/types';
import { isTaskOverdue } from '@/utils/calculations';
import { toDateKey } from '@/utils/date';

const CATEGORIES: TaskCategory[] = ['personal', 'work', 'health', 'home', 'other'];
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];
const RECURRENCES: TaskRecurrence[] = ['none', 'daily', 'weekly', 'monthly'];

const taskSchema = z.object({
  title: z.string().trim().min(1, 'Please enter a task title'),
  category: z.enum(['personal', 'work', 'health', 'home', 'other']),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']),
  notes: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export default function TasksScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const todayKey = useMyAIStore((s) => s.todayKey);
  const tasks = useMyAIStore((s) => s.tasks);
  const addTaskItem = useMyAIStore((s) => s.addTaskItem);
  const editTaskItem = useMyAIStore((s) => s.editTaskItem);
  const toggleTaskItem = useMyAIStore((s) => s.toggleTaskItem);
  const removeTaskItem = useMyAIStore((s) => s.removeTaskItem);

  const [viewFilter, setViewFilter] = useState<'today' | 'upcoming' | 'overdue' | 'completed'>(
    'today'
  );
  const [catFilter, setCatFilter] = useState<TaskCategory | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      category: 'personal',
      dueDate: todayKey,
      dueTime: '',
      priority: 'medium',
      recurrence: 'none',
      notes: '',
    },
  });

  const openCreate = () => {
    setEditingTask(null);
    reset({
      title: '',
      category: 'personal',
      dueDate: toDateKey(),
      dueTime: '',
      priority: 'medium',
      recurrence: 'none',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditingTask(task);
    reset({
      title: task.title,
      category: task.category,
      dueDate: task.dueDate ?? toDateKey(),
      dueTime: task.dueTime ?? '',
      priority: task.priority,
      recurrence: task.recurrence,
      notes: task.notes ?? '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: TaskFormValues) => {
    if (editingTask) {
      await editTaskItem(editingTask.id, {
        title: values.title,
        category: values.category,
        dueDate: values.dueDate?.trim() || null,
        dueTime: values.dueTime?.trim() || null,
        priority: values.priority,
        recurrence: values.recurrence,
        notes: values.notes?.trim() || null,
      });
    } else {
      await addTaskItem({
        title: values.title,
        category: values.category,
        dueDate: values.dueDate?.trim() || toDateKey(),
        dueTime: values.dueTime?.trim() || null,
        priority: values.priority,
        recurrence: values.recurrence,
        notes: values.notes?.trim() || null,
      });
    }
    setModalOpen(false);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (viewFilter === 'completed') return t.isCompleted;
      if (t.isCompleted) return false;
      if (viewFilter === 'overdue') return isTaskOverdue(t, todayKey);
      if (viewFilter === 'upcoming') return Boolean(t.dueDate && t.dueDate > todayKey);
      return !t.dueDate || t.dueDate === todayKey;
    });
  }, [tasks, viewFilter, catFilter, todayKey]);

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Task Manager"
        subtitle="Personal, work, health & home tasks saved in SQLite"
        rightNode={<PrimaryButton label="+ Task" compact onPress={openCreate} />}
      />

      <View style={styles.chipRow}>
        {[
          { key: 'today' as const, label: 'Today' },
          { key: 'upcoming' as const, label: 'Upcoming' },
          { key: 'overdue' as const, label: 'Overdue' },
          { key: 'completed' as const, label: 'Completed' },
        ].map((v) => (
          <Chip
            key={v.key}
            label={v.label}
            selected={viewFilter === v.key}
            onPress={() => setViewFilter(v.key)}
          />
        ))}
      </View>

      <View style={styles.chipRow}>
        <Chip
          label="All Categories"
          selected={catFilter === 'all'}
          onPress={() => setCatFilter('all')}
        />
        {CATEGORIES.map((cat) => (
          <Chip
            key={cat}
            label={cat}
            selected={catFilter === cat}
            onPress={() => setCatFilter(cat)}
          />
        ))}
      </View>

      <Card>
        <SectionTitle title={`${viewFilter.toUpperCase()} (${filteredTasks.length})`} />
        {filteredTasks.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No tasks in this view"
              message="Tap + Task to add one with a quick entry."
            />
          </View>
        ) : (
          <View style={styles.listGap}>
            {filteredTasks.map((task) => (
              <Pressable
                key={task.id}
                onPress={() => toggleTaskItem(task.id)}
                style={[styles.taskRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <Ionicons
                  name={task.isCompleted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={task.isCompleted ? c.primary : c.textMuted}
                />
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.taskTitle,
                      {
                        color: c.text,
                        textDecorationLine: task.isCompleted ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {task.title}
                  </Text>
                  <Text style={[styles.taskMeta, { color: c.textSecondary }]}>
                    {task.category} • {task.priority}
                    {task.dueDate ? ` • ${task.dueDate}` : ''}
                    {task.dueTime ? ` ${task.dueTime}` : ''}
                    {task.recurrence !== 'none' ? ` • repeats ${task.recurrence}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    openEdit(task);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="create-outline" size={18} color={c.primary} />
                </Pressable>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    removeTaskItem(task.id);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                </Pressable>
              </Pressable>
            ))}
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
              {editingTask ? 'Edit Task' : 'Quick Add Task'}
            </Text>

            <Controller
              control={control}
              name="title"
              render={({ field: { value, onChange } }) => (
                <ThemedInput
                  label="Title"
                  value={value}
                  onChangeText={onChange}
                  error={errors.title?.message}
                  placeholder="What do you want to get done?"
                />
              )}
            />

            <Text style={[styles.lbl, { color: c.text }]}>Category</Text>
            <Controller
              control={control}
              name="category"
              render={({ field: { value, onChange } }) => (
                <View style={styles.chipRow}>
                  {CATEGORIES.map((cat) => (
                    <Chip
                      key={cat}
                      label={cat}
                      selected={value === cat}
                      onPress={() => onChange(cat)}
                    />
                  ))}
                </View>
              )}
            />

            <View style={styles.twoCol}>
              <View style={styles.flexOne}>
                <Controller
                  control={control}
                  name="dueDate"
                  render={({ field: { value, onChange } }) => (
                    <DateTimePickerField
                      label="Due Date"
                      mode="date"
                      value={value || toDateKey()}
                      onChange={onChange}
                    />
                  )}
                />
              </View>
              <View style={styles.flexOne}>
                <Controller
                  control={control}
                  name="dueTime"
                  render={({ field: { value, onChange } }) => (
                    <DateTimePickerField
                      label="Due Time (opt.)"
                      mode="time"
                      value={value || '09:00'}
                      onChange={onChange}
                    />
                  )}
                />
              </View>
            </View>

            <Text style={[styles.lbl, { color: c.text }]}>Priority & Recurrence</Text>
            <Controller
              control={control}
              name="priority"
              render={({ field: { value, onChange } }) => (
                <View style={styles.chipRow}>
                  {PRIORITIES.map((p) => (
                    <Chip
                      key={p}
                      label={p}
                      selected={value === p}
                      onPress={() => onChange(p)}
                    />
                  ))}
                </View>
              )}
            />

            <Controller
              control={control}
              name="recurrence"
              render={({ field: { value, onChange } }) => (
                <View style={styles.chipRow}>
                  {RECURRENCES.map((r) => (
                    <Chip
                      key={r}
                      label={r === 'none' ? 'One-time' : r}
                      selected={value === r}
                      onPress={() => onChange(r)}
                    />
                  ))}
                </View>
              )}
            />

            <Controller
              control={control}
              name="notes"
              render={({ field: { value, onChange } }) => (
                <ThemedInput
                  label="Notes (optional)"
                  value={value ?? ''}
                  onChangeText={onChange}
                />
              )}
            />

            <View style={styles.twoCol}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setModalOpen(false)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Save Task"
                onPress={handleSubmit(onSubmit)}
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  spacer: {
    marginTop: 10,
  },
  listGap: {
    gap: 8,
    marginTop: 10,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  flexOne: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  taskMeta: {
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
  lbl: {
    fontSize: 13,
    fontWeight: '700',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
});
