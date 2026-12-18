import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';

export type LogoVariant = 'primary' | 'horizontal' | 'icon' | 'monochrome' | 'splash';

interface MyAILogoProps {
  variant?: LogoVariant;
  size?: number;
  showTagline?: boolean;
  animated?: boolean;
}

const UPLOADED_LOGO = require('../../../assets/images/myai-logo.png');

export function MyAILogo({
  variant = 'primary',
  size = 64,
  showTagline = false,
  animated = true,
}: MyAILogoProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const hoverY = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!animated) return;
    hoverY.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(2.5, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.98, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [animated, hoverY, pulse]);

  const animatedStyle = useAnimatedStyle(() =>
    animated
      ? {
          transform: [{ translateY: hoverY.value }, { scale: pulse.value }],
        }
      : {}
  );

  if (variant === 'monochrome') {
    return (
      <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
        <Path
          d="M254 248C218 152 118 108 86 166C66 206 118 266 242 260C178 268 134 314 154 364C172 404 234 368 252 294Z"
          fill={c.text}
        />
        <Path
          d="M258 248C294 152 394 108 426 166C446 206 394 266 270 260C334 268 378 314 358 364C340 404 278 368 260 294Z"
          fill={c.text}
        />
      </Svg>
    );
  }

  const radius = Math.round(size * 0.25);
  const logoImage = (
    <Animated.View
      style={[
        styles.logoFrame,
        {
          width: size,
          height: size,
          borderRadius: radius,
          shadowColor: c.primary,
          borderColor: c.border,
        },
        animatedStyle,
      ]}
    >
      <Image
        source={UPLOADED_LOGO}
        style={{ width: size, height: size, borderRadius: radius }}
        resizeMode="cover"
      />
    </Animated.View>
  );

  if (variant === 'horizontal') {
    return (
      <View style={styles.horizontalRow}>
        {logoImage}
        <View style={styles.textBlock}>
          <Text style={[styles.brandName, { color: c.text }]}>MyAI</Text>
          {showTagline && (
            <Text style={[styles.tagline, { color: c.textSecondary }]}>
              Your Life. Your Rhythm. Your Growth.
            </Text>
          )}
        </View>
      </View>
    );
  }

  return logoImage;
}

const styles = StyleSheet.create({
  logoFrame: {
    overflow: 'hidden',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textBlock: {
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
});
