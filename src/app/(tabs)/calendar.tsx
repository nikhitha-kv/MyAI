import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ActivityTypeFilter,
  DayActivitySummary,
  getMonthActivityMap,
} from '@/database/repositories/calendarRepository';
import { Card, Chip, ScreenContainer, SectionTitle } from '@/components/ui/Primitives';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { formatDisplayDate, getMonthCalendarGrid, toDateKey } from '@/utils/date';

const FILTERS: { key: ActivityTypeFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'food', label: 'Meals' },
  { key: 'water', label: 'Water' },
  { key: 'medicine', label: 'Medicine' },
  { key: 'weight', label: 'Weight' },
  { key: 'sleep', label: 'Sleep' },
  { key: 'cycle', label: 'Cycle' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'habits', label: 'Habits' },
  { key: 'movement', label: 'Movement' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const profile = useMyAIStore((s) => s.profile);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth0, setViewMonth0] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(toDateKey());
  const [filter, setFilter] = useState<ActivityTypeFilter>('all');
  const [activityMap, setActivityMap] = useState<Map<string, DayActivitySummary>>(new Map());

  const loadMonth = useCallback(async () => {
    const map = await getMonthActivityMap(viewYear, viewMonth0);
    setActivityMap(map);
  }, [viewYear, viewMonth0]);

  useFocusEffect(
    useCallback(() => {
      loadMonth().catch(() => {});
    }, [loadMonth])
  );

  const gridCells = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const monthTitle = new Date(viewYear, viewMonth0, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth0 + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth0(next.getMonth());
  };

  const hasMatchingActivity = (summary: DayActivitySummary | undefined): boolean => {
    if (!summary) return false;
    switch (filter) {
      case 'food':
        return summary.mealsCount > 0;
      case 'water':
        return summary.waterMl > 0;
      case 'medicine':
        return summary.medicinesTotal > 0;
      case 'weight':
        return summary.weightKg !== null;
      case 'sleep':
        return summary.sleepMinutes > 0;
      case 'cycle':
        return summary.hasCycleLog;
      case 'tasks':
        return summary.tasksCompleted > 0 || summary.tasksPending > 0;
      case 'habits':
        return summary.habitsCompleted > 0;
      case 'movement':
        return summary.movementBreaks > 0;
      case 'all':
      default:
        return (
          summary.mealsCount > 0 ||
          summary.waterMl > 0 ||
          summary.medicinesTotal > 0 ||
          summary.weightKg !== null ||
          summary.sleepMinutes > 0 ||
          summary.hasCycleLog ||
          summary.tasksCompleted > 0 ||
          summary.habitsCompleted > 0 ||
          summary.movementBreaks > 0
        );
    }
  };

  const selectedSummary = activityMap.get(selectedDateKey);

  return (
    <ScreenContainer>
      <SectionTitle
        title="Activity Calendar"
        subtitle="Filter by module and tap any day to inspect your history"
      />

      <View style={styles.filterWrap}>
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            selected={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </View>

      <Card>
        <View style={styles.monthHeader}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <Text style={[styles.monthLabel, { color: c.text }]}>{monthTitle}</Text>
          <Pressable onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={c.text} />
          </Pressable>
        </View>

        <View style={styles.weekHeader}>
          {WEEKDAYS.map((wd) => (
            <Text key={wd} style={[styles.weekCell, { color: c.textMuted }]}>
              {wd}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {gridCells.map((dateKey, idx) => {
            if (!dateKey) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }
            const dayNum = Number(dateKey.split('-')[2]);
            const summary = activityMap.get(dateKey);
            const isSelected = dateKey === selectedDateKey;
            const active = hasMatchingActivity(summary);

            return (
              <Pressable
                key={dateKey}
                onPress={() => setSelectedDateKey(dateKey)}
                style={[
                  styles.dayCell,
                  {
                    backgroundColor: isSelected
                      ? c.primary
                      : active
                        ? c.primarySoft
                        : 'transparent',
                    borderColor: isSelected ? c.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    { color: isSelected ? c.primaryText : c.text },
                  ]}
                >
                  {dayNum}
                </Text>
                <View style={styles.dotRow}>
                  {summary && summary.mealsCount > 0 && (
                    <View style={[styles.dot, { backgroundColor: c.food }]} />
                  )}
                  {summary && summary.waterMl > 0 && (
                    <View style={[styles.dot, { backgroundColor: c.water }]} />
                  )}
                  {summary && summary.hasCycleLog && profile?.menstrualTrackingEnabled && (
                    <View style={[styles.dot, { backgroundColor: c.cycle }]} />
                  )}
                  {summary && summary.habitsCompleted > 0 && (
                    <View style={[styles.dot, { backgroundColor: c.success }]} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <SectionTitle
          title={formatDisplayDate(selectedDateKey)}
          subtitle="Recorded activity summary"
        />
        {!selectedSummary ? (
          <Text style={[styles.emptyDetail, { color: c.textSecondary }]}>
            No activity recorded on this date yet.
          </Text>
        ) : (
          <View style={styles.detailGrid}>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Meals logged: {selectedSummary.mealsCount} (~{Math.round(selectedSummary.caloriesEst)} kcal est.)
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Water intake: {selectedSummary.waterMl} ml
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Medicine status: {selectedSummary.medicinesTaken}/{selectedSummary.medicinesTotal} taken
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Weight:{' '}
              {selectedSummary.weightKg !== null ? `${selectedSummary.weightKg} kg` : 'Not logged'}
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Sleep:{' '}
              {selectedSummary.sleepMinutes > 0
                ? `${(selectedSummary.sleepMinutes / 60).toFixed(1)} hours`
                : 'Not logged'}
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Habits completed: {selectedSummary.habitsCompleted} • Movement breaks:{' '}
              {selectedSummary.movementBreaks}
            </Text>
            <Text style={[styles.detailRow, { color: c.text }]}>
              Tasks: {selectedSummary.tasksCompleted} done, {selectedSummary.tasksPending} pending
            </Text>
            {profile?.menstrualTrackingEnabled && selectedSummary.hasCycleLog && (
              <Text style={[styles.detailRow, { color: c.cycle }]}>
                Private cycle / symptom log recorded on this date.
              </Text>
            )}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    padding: 6,
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekCell: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    gap: 3,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    height: 5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  emptyDetail: {
    marginTop: 10,
    fontSize: 13,
  },
  detailGrid: {
    marginTop: 10,
    gap: 6,
  },
  detailRow: {
    fontSize: 14,
  },
});
