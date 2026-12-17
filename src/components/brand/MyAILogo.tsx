import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';

export type LogoVariant = 'primary' | 'horizontal' | 'icon' | 'monochrome' | 'splash';

interface MyAILogoProps {
  variant?: LogoVariant;
  size?: number;
  showTagline?: boolean;
  animated?: boolean;
}

export function MyAILogo({
  variant = 'primary',
  size = 64,
  showTagline = false,
  animated = true,
}: MyAILogoProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const hoverY = useSharedValue(0);
  const flutterX = useSharedValue(1);

  useEffect(() => {
    if (!animated) return;
    hoverY.value = withRepeat(
      withSequence(
        withTiming(-2.5, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
        withTiming(2, { duration: 1900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    flutterX.value = withRepeat(
      withSequence(
        withTiming(0.94, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.02, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [animated, hoverY, flutterX]);

  const animatedStyle = useAnimatedStyle(() =>
    animated
      ? {
          transform: [{ translateY: hoverY.value }, { scaleX: flutterX.value }],
        }
      : {}
  );

  const isMono = variant === 'monochrome';
  const upLeftStart = isMono ? c.text : c.secondary;
  const upLeftEnd = isMono ? c.text : c.primary;
  const lowLeftStart = isMono ? c.text : c.primary;
  const lowLeftEnd = isMono ? c.text : c.tabActive;
  const bodyColor = isMono ? c.text : c.text;
  const ribbonColor = isMono ? c.background : '#FFFDF8';
  const sparkleColor = isMono ? c.text : c.sparkle;

  const iconSvg = (
    <Animated.View style={animatedStyle}>
      <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
        <Defs>
          <LinearGradient id="myaiUpL" x1="86" y1="130" x2="252" y2="264" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={upLeftStart} />
            <Stop offset="100%" stopColor={upLeftEnd} />
          </LinearGradient>
          <LinearGradient id="myaiUpR" x1="426" y1="130" x2="260" y2="264" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={upLeftStart} />
            <Stop offset="100%" stopColor={upLeftEnd} />
          </LinearGradient>
          <LinearGradient id="myaiLowL" x1="140" y1="260" x2="256" y2="390" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={lowLeftStart} />
            <Stop offset="100%" stopColor={lowLeftEnd} />
          </LinearGradient>
        </Defs>

        {(variant === 'primary' || variant === 'splash') && (
          <>
            <Rect
              x="16"
              y="16"
              width="480"
              height="480"
              rx="124"
              fill={c.primarySoft}
              stroke={c.border}
              strokeWidth="8"
            />
            <Circle cx="256" cy="256" r="180" fill="#FFFFFF" fillOpacity={0.22} />
          </>
        )}

        {/* Lower Wings */}
        <Path
          d="M246 262C178 268 134 314 154 364C172 404 234 368 252 294Z"
          fill="url(#myaiLowL)"
        />
        <Path
          d="M266 262C334 268 378 314 358 364C340 404 278 368 260 294Z"
          fill="url(#myaiLowL)"
        />

        {/* Upper Wings */}
        <Path
          d="M254 248C218 152 118 108 86 166C66 206 118 266 242 260Z"
          fill="url(#myaiUpL)"
          stroke="#FFFDF5"
          strokeOpacity={isMono ? 0 : 0.45}
          strokeWidth="3"
        />
        <Path
          d="M258 248C294 152 394 108 426 166C446 206 394 266 270 260Z"
          fill="url(#myaiUpR)"
          stroke="#FFFDF5"
          strokeOpacity={isMono ? 0 : 0.45}
          strokeWidth="3"
        />

        {/* Organic Wing Venation & Spots */}
        {!isMono && (
          <>
            <Path
              d="M242 248C195 204 150 172 110 166M242 254C190 232 148 222 112 218M270 248C317 204 362 172 402 166M270 254C322 232 364 222 400 218M244 278C210 304 186 330 172 352M268 278C302 304 326 330 340 352"
              stroke="#F4FFF8"
              strokeOpacity={0.42}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <Circle cx="126" cy="180" r="8" fill={sparkleColor} fillOpacity={0.62} />
            <Circle cx="386" cy="180" r="8" fill={sparkleColor} fillOpacity={0.62} />
          </>
        )}

        {/* Infinity Ribbon */}
        {!isMono && (
          <Path
            d="M184 256C184 224 226 224 256 256C286 288 328 288 328 256C328 224 286 224 256 256C226 288 184 288 184 256Z"
            stroke={ribbonColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeOpacity={0.92}
          />
        )}

        {/* Sculpted Body & Head */}
        <Rect x="249" y="206" width="14" height="110" rx="7" fill={bodyColor} />
        <Circle cx="256" cy="201" r="9" fill={bodyColor} />
        <Path
          d="M252 196C240 170 224 160 212 164"
          stroke={bodyColor}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <Path
          d="M260 196C272 170 288 160 300 164"
          stroke={bodyColor}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Luminous AI Crystal Sparkle */}
        {!isMono && <Circle cx="256" cy="146" r="32" fill={sparkleColor} fillOpacity={0.26} />}
        <Path
          d="M256 112L263 139L290 146L263 153L256 180L249 153L222 146L249 139L256 112Z"
          fill={sparkleColor}
        />
        <Circle cx="256" cy="256" r="8" fill={ribbonColor} />
      </Svg>
    </Animated.View>
  );

  if (variant === 'horizontal') {
    return (
      <View style={styles.horizontalRow}>
        {iconSvg}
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

  return iconSvg;
}

const styles = StyleSheet.create({
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    fontWeight: '500',
    marginTop: 1,
  },
});
