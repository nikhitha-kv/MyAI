import React, { useId } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export function ScreenContainer({
  children,
  scroll = true,
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const bgGradId = useId().replace(/:/g, '_');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      {/* Full-bleed 3-stop theme gradient across light and dark modes */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={theme.decorations.gradientTop} />
              <Stop offset="50%" stopColor={theme.decorations.gradientMid} />
              <Stop offset="100%" stopColor={theme.decorations.gradientBottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${bgGradId})`} />
        </Svg>
      </View>

      {/* Subtle theme-specific ambient illustration */}
      {theme.decorations.showStars && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height={220} viewBox="0 0 400 220">
            <Circle cx="44" cy="36" r="1.6" fill={c.sparkle} fillOpacity={0.7} />
            <Circle cx="132" cy="24" r="1.2" fill={c.sparkle} fillOpacity={0.5} />
            <Circle cx="240" cy="48" r="1.8" fill={c.primary} fillOpacity={0.45} />
            <Circle cx="330" cy="30" r="1.5" fill={c.sparkle} fillOpacity={0.75} />
            <Circle cx="366" cy="96" r="1.2" fill={c.sparkle} fillOpacity={0.55} />
            <Circle cx="82" cy="110" r="1.3" fill={c.accent} fillOpacity={0.5} />
          </Svg>
        </View>
      )}
      {theme.decorations.showBotanicalAccents && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height={180} viewBox="0 0 400 180">
            <Path
              d="M340 -10C350 38 386 64 410 72C374 80 338 56 324 14Z"
              fill={c.primarySoft}
              fillOpacity={0.55}
            />
            <Path
              d="M-10 42C24 44 52 72 58 104C28 92 4 70 -10 42Z"
              fill={c.accentSoft}
              fillOpacity={0.65}
            />
          </Svg>
        </View>
      )}

      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flexContent, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  elevated = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? c.surfaceElevated : c.surface,
          borderColor: c.borderSubtle,
          shadowColor: c.shadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  rightAction,
}: {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTextCol}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sectionSub, { color: c.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {rightAction}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  compact = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const bg =
    variant === 'primary'
      ? c.primary
      : variant === 'secondary'
        ? c.primarySoft
        : variant === 'danger'
          ? c.dangerSoft
          : 'transparent';

  const fg =
    variant === 'primary'
      ? c.primaryText
      : variant === 'danger'
        ? c.danger
        : c.primary;

  const borderColor =
    variant === 'ghost'
      ? c.border
      : variant === 'danger'
        ? c.danger
        : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        compact && styles.btnCompact,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'ghost' ? 1 : 0,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.btnText, compact && styles.btnTextCompact, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  tintColor,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tintColor?: string;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const activeColor = tintColor ?? c.primary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? activeColor : c.surfaceElevated,
          borderColor: selected ? activeColor : c.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? c.primaryText : c.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ThemedInput({
  label,
  hint,
  error,
  ...props
}: TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  return (
    <View style={styles.inputGroup}>
      {label ? <Text style={[styles.inputLabel, { color: c.text }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.textMuted}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: c.backgroundSecondary,
            borderColor: error ? c.danger : c.border,
            color: c.text,
          },
          props.style,
        ]}
      />
      {error ? (
        <Text style={[styles.inputError, { color: c.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.inputHint, { color: c.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  return (
    <View style={[styles.emptyBox, { backgroundColor: c.surfaceElevated, borderColor: c.borderSubtle }]}>
      <Text style={[styles.emptyTitle, { color: c.text }]}>{title}</Text>
      <Text style={[styles.emptyMsg, { color: c.textSecondary }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 100,
    gap: Spacing.md,
  },
  flexContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  card: {
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTextCol: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  btn: {
    minHeight: 46,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCompact: {
    minHeight: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.sm,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  btnTextCompact: {
    fontSize: 13,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  inputHint: {
    fontSize: 12,
  },
  inputError: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    padding: Spacing.lg,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyMsg: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
