import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';

export type LogoVariant = 'primary' | 'horizontal' | 'icon' | 'monochrome' | 'splash';

interface MyAILogoProps {
  variant?: LogoVariant;
  size?: number;
  showTagline?: boolean;
}

export function MyAILogo({
  variant = 'primary',
  size = 64,
  showTagline = false,
}: MyAILogoProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const isMono = variant === 'monochrome';
  const leftStart = isMono ? c.text : c.primary;
  const leftEnd = isMono ? c.text : c.secondary;
  const rightStart = isMono ? c.text : c.secondary;
  const rightEnd = isMono ? c.text : c.primary;
  const bodyColor = isMono ? c.text : c.text;
  const ribbonColor = isMono ? c.background : '#FFFDF8';
  const sparkleColor = isMono ? c.text : c.sparkle;

  const iconSvg = (
    <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
      <Defs>
        <LinearGradient id="myaiWingL" x1="110" y1="140" x2="256" y2="350" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={leftStart} />
          <Stop offset="100%" stopColor={leftEnd} />
        </LinearGradient>
        <LinearGradient id="myaiWingR" x1="402" y1="140" x2="256" y2="350" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={rightStart} />
          <Stop offset="100%" stopColor={rightEnd} />
        </LinearGradient>
      </Defs>

      {(variant === 'primary' || variant === 'splash') && (
        <Rect
          x="16"
          y="16"
          width="480"
          height="480"
          rx="120"
          fill={c.primarySoft}
          stroke={c.border}
          strokeWidth="8"
        />
      )}

      {/* Left Wing */}
      <Path
        d="M254 252C210 155 112 118 98 176C86 226 144 268 236 266C200 284 148 310 158 354C168 394 226 368 254 294Z"
        fill="url(#myaiWingL)"
      />
      {/* Right Wing */}
      <Path
        d="M258 252C302 155 400 118 414 176C426 226 368 268 276 266C312 284 364 310 354 354C344 394 286 368 258 294Z"
        fill="url(#myaiWingR)"
      />
      {/* Infinity Ribbon */}
      {!isMono && (
        <Path
          d="M180 256C180 228 220 228 256 256C292 284 332 284 332 256C332 228 292 228 256 256C220 284 180 284 180 256Z"
          stroke={ribbonColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeOpacity={0.9}
        />
      )}
      {/* Body & Antennae */}
      <Rect x="249" y="198" width="14" height="118" rx="7" fill={bodyColor} />
      <Path
        d="M251 200C240 176 226 168 216 168"
        stroke={bodyColor}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <Path
        d="M261 200C272 176 286 168 296 168"
        stroke={bodyColor}
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Central Glowing AI Sparkle */}
      <Path
        d="M256 118L264 145L291 153L264 161L256 188L248 161L221 153L248 145L256 118Z"
        fill={sparkleColor}
      />
      <Circle cx="256" cy="256" r="10" fill={ribbonColor} />
    </Svg>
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
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
});
