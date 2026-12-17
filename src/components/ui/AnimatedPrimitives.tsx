import React, { useEffect } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';

export function AnimatedEntrance({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 55)
        .duration(420)
        .springify()
        .damping(16)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function BouncyPressable({
  onPress,
  children,
  style,
  disabled = false,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.96, { damping: 14, stiffness: 280 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 12, stiffness: 240 }));
        }}
        style={{ opacity: disabled ? 0.5 : 1 }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function AnimatedProgressBar({
  progressPct,
  color,
  height = 9,
}: {
  progressPct: number;
  color?: string;
  height?: number;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const clamped = Math.max(0, Math.min(100, progressPct));
  const widthPct = useSharedValue(clamped);

  useEffect(() => {
    widthPct.value = withSpring(clamped, { damping: 15, stiffness: 130 });
  }, [clamped, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <View style={[styles.barTrack, { backgroundColor: c.chartGrid, height }]}>
      <Animated.View
        style={[
          styles.barFill,
          { backgroundColor: color ?? c.primary, height },
          fillStyle,
        ]}
      />
    </View>
  );
}

export function GradientSurface({
  startColor,
  endColor,
  borderColor,
  borderRadius = 24,
  style,
  children,
}: {
  startColor?: string;
  endColor?: string;
  borderColor?: string;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const cStart = startColor ?? c.surfaceElevated;
  const cEnd = endColor ?? c.primarySoft;

  return (
    <View
      style={[
        styles.gradCard,
        {
          borderRadius,
          borderColor: borderColor ?? c.border,
          shadowColor: c.shadow,
        },
        style,
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={cStart} />
              <Stop offset="100%" stopColor={cEnd} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#cardGrad)" />
        </Svg>
      </View>
      {children}
    </View>
  );
}

export function AmbientFloatingOrbs() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const driftA = useSharedValue(0);
  const driftB = useSharedValue(0);

  useEffect(() => {
    driftA.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 2800, easing: Easing.inOut(Easing.ease) }),
        withTiming(6, { duration: 2800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    driftB.value = withRepeat(
      withSequence(
        withTiming(7, { duration: 3400, easing: Easing.inOut(Easing.ease) }),
        withTiming(-6, { duration: 3400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [driftA, driftB]);

  const orbAStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: driftA.value }],
  }));
  const orbBStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: driftB.value }],
  }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.orbLarge, { backgroundColor: c.glow }, orbAStyle]} />
      <Animated.View
        style={[
          styles.orbSmall,
          { backgroundColor: c.accentSoft, opacity: 0.65 },
          orbBStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  barTrack: {
    borderRadius: 999,
    overflow: 'hidden',
    width: '100%',
  },
  barFill: {
    borderRadius: 999,
  },
  gradCard: {
    overflow: 'hidden',
    borderWidth: 1,
    padding: 18,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 3,
  },
  orbLarge: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -40,
    right: -30,
  },
  orbSmall: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    bottom: -20,
    left: -18,
  },
});
