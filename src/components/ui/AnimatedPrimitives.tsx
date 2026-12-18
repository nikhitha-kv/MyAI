import React, { useEffect, useId } from 'react';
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
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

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
      entering={FadeInDown.delay(Math.min(index, 8) * 65)
        .duration(460)
        .springify()
        .damping(14)}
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
          scale.set(withSpring(0.95, { damping: 12, stiffness: 300 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 10, stiffness: 240 }));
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
  secondaryColor,
  height = 9,
}: {
  progressPct: number;
  color?: string;
  secondaryColor?: string;
  height?: number;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const gradId = useId().replace(/:/g, '_');
  const clamped = Math.max(0, Math.min(100, progressPct));
  const widthPct = useSharedValue(clamped);

  useEffect(() => {
    widthPct.value = withSpring(clamped, { damping: 14, stiffness: 120 });
  }, [clamped, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <View style={[styles.barTrack, { backgroundColor: c.chartGrid, height }]}>
      <Animated.View style={[styles.barFill, { height }, fillStyle]}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 10">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={color ?? c.primary} />
              <Stop offset="100%" stopColor={secondaryColor ?? c.secondary} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="10" rx="5" fill={`url(#${gradId})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function GradientSurface({
  startColor,
  midColor,
  endColor,
  borderColor,
  borderRadius = 24,
  style,
  children,
}: {
  startColor?: string;
  midColor?: string;
  endColor?: string;
  borderColor?: string;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const gradId = useId().replace(/:/g, '_');
  const cStart = startColor ?? c.surfaceElevated;
  const cMid = midColor ?? cStart;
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
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={cStart} />
              <Stop offset="52%" stopColor={cMid} />
              <Stop offset="100%" stopColor={cEnd} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${gradId})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

/**
 * Noticeable drifting sparkles & floating petals inside sanctuary/hero cards.
 */
export function FloatingSparkleField() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const drift1 = useSharedValue(0);
  const drift2 = useSharedValue(0);
  const twinkle = useSharedValue(0.35);

  useEffect(() => {
    drift1.value = withRepeat(
      withSequence(
        withTiming(-12, { duration: 2400, easing: Easing.inOut(Easing.ease) }),
        withTiming(10, { duration: 2400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    drift2.value = withRepeat(
      withSequence(
        withTiming(11, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(-9, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    twinkle.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.3, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [drift1, drift2, twinkle]);

  const layerAStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drift1.value }, { translateX: drift2.value * 0.4 }],
    opacity: twinkle.value,
  }));
  const layerBStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drift2.value }, { translateX: drift1.value * 0.5 }],
    opacity: 1.15 - twinkle.value * 0.6,
  }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, layerAStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 180">
          <Path d="M46 28L49 36L57 39L49 42L46 50L43 42L35 39L43 36Z" fill={c.sparkle} />
          <Circle cx="268" cy="36" r="4" fill={c.secondary} fillOpacity={0.75} />
          <Path d="M180 18L182 24L188 26L182 28L180 34L178 28L172 26L178 24Z" fill={c.accent} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, layerBStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 180">
          <Circle cx="94" cy="138" r="5" fill={c.primary} fillOpacity={0.45} />
          <Path d="M292 120L294.5 127L302 129.5L294.5 132L292 139L289.5 132L282 129.5L289.5 127Z" fill={c.sparkle} />
          <Circle cx="215" cy="146" r="3.5" fill={c.secondary} fillOpacity={0.65} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/**
 * Animated pulsing water wave fill bar/tank for hydration visual delight.
 */
export function AnimatedWaterWave({
  progressPct,
  height = 54,
}: {
  progressPct: number;
  height?: number;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const waveGradId = useId().replace(/:/g, '_');
  const clamped = Math.max(6, Math.min(100, progressPct));

  const waveShift = useSharedValue(0);
  const levelPct = useSharedValue(clamped);

  useEffect(() => {
    waveShift.value = withRepeat(
      withSequence(
        withTiming(-18, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [waveShift]);

  useEffect(() => {
    levelPct.value = withSpring(clamped, { damping: 14, stiffness: 110 });
  }, [clamped, levelPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${levelPct.value}%`,
  }));

  const waveAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: waveShift.value * 0.14 }],
  }));

  return (
    <View style={[styles.waterTank, { height, backgroundColor: c.surface, borderColor: c.water }]}>
      <Animated.View style={[styles.waterFillWrap, fillStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, waveAnimStyle]}>
          <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 40">
            <Defs>
              <LinearGradient id={waveGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={c.water} />
                <Stop offset="100%" stopColor={c.secondary} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="40" fill={`url(#${waveGradId})`} fillOpacity={0.34} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

export function AmbientFloatingOrbs() {
  return <FloatingSparkleField />;
}

const styles = StyleSheet.create({
  barTrack: {
    borderRadius: 999,
    overflow: 'hidden',
    width: '100%',
  },
  barFill: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  gradCard: {
    overflow: 'hidden',
    borderWidth: 1,
    padding: 16,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 3,
  },
  waterTank: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  waterFillWrap: {
    height: '100%',
    overflow: 'hidden',
  },
});
