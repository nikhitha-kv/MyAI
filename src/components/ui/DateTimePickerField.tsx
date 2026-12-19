import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useMyAITheme } from '@/theme/ThemeProvider';
import { parseDateKey, toDateKey } from '@/utils/date';

interface DateTimePickerFieldProps {
  label?: string;
  mode: 'date' | 'time';
  /** YYYY-MM-DD for date, HH:mm for time */
  value: string;
  onChange: (nextValue: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  accessibilityLabel?: string;
}

function formatTimeDisplay(hhmm: string): string {
  const parts = hhmm.split(':');
  const h = Number(parts[0] ?? 7);
  const m = Number(parts[1] ?? 30);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function DateTimePickerField({
  label,
  mode,
  value,
  onChange,
  minimumDate,
  maximumDate,
  accessibilityLabel,
}: DateTimePickerFieldProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const [show, setShow] = useState(false);

  const pickerDate = useMemo(() => {
    if (mode === 'date') {
      return value ? parseDateKey(value) : new Date();
    }
    const [hStr, mStr] = (value || '08:00').split(':');
    const d = new Date();
    d.setHours(Number(hStr ?? 8), Number(mStr ?? 0), 0, 0);
    return d;
  }, [mode, value]);

  const handleNativeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShow(false);
    }
    if (event.type === 'dismissed' || !selected) {
      return;
    }
    if (mode === 'date') {
      onChange(toDateKey(selected));
    } else {
      const hh = String(selected.getHours()).padStart(2, '0');
      const mm = String(selected.getMinutes()).padStart(2, '0');
      onChange(`${hh}:${mm}`);
    }
  };

  const displayText =
    mode === 'date' ? value || toDateKey() : formatTimeDisplay(value || '08:00');

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: c.textSecondary }]}>{label}</Text> : null}
      <Pressable
        onPress={() => setShow(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? `Select ${mode}`}
        style={[
          styles.button,
          { backgroundColor: c.surfaceTint, borderColor: c.border },
        ]}
      >
        <Ionicons
          name={mode === 'date' ? 'calendar-outline' : 'time-outline'}
          size={18}
          color={c.primary}
        />
        <Text style={[styles.valueText, { color: c.text }]}>{displayText}</Text>
        <Ionicons name="chevron-down" size={16} color={c.textMuted} />
      </Pressable>
      {show ? (
        <DateTimePicker
          value={pickerDate}
          mode={mode}
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={handleNativeChange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  valueText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
  },
});
