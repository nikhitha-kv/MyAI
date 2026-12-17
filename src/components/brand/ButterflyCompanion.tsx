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
import Svg, { Circle, Path } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';
import { ButterflyStage } from '@/types';

interface ButterflyCompanionProps {
  stage: ButterflyStage;
  size?: number;
  compact?: boolean;
}

const STAGE_LABELS: Record<ButterflyStage, { title: string; subtitle: string }> = {
  initial: {
    title: 'Sprouting Wings',
    subtitle: 'Every small sip, meal log, and pause helps me grow.',
  },
  growing: {
    title: 'Gentle Flutter',
    subtitle: 'Your daily rhythm is finding a soft, steady flow.',
  },
  blooming: {
    title: 'Blooming Balance',
    subtitle: 'Consistent gentle care is shining through.',
  },
  flourishing: {
    title: 'Flourishing Light',
    subtitle: 'Radiant consistency — one calm step at a time!',
  },
};

export function ButterflyCompanion({
  stage,
  size = 84,
  compact = false,
}: ButterflyCompanionProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const floatY = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(2, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.97, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [floatY, pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: pulse.value }],
  }));

  const wingPrimary =
    stage === 'initial'
      ? c.secondary
      : stage === 'growing'
        ? c.primary
        : stage === 'blooming'
          ? c.primary
          : c.accent;

  const wingSecondary =
    stage === 'flourishing' ? c.primary : stage === 'blooming' ? c.accent : c.secondary;

  const auraOpacity =
    stage === 'initial' ? 0.14 : stage === 'growing' ? 0.24 : stage === 'blooming' ? 0.34 : 0.45;

  const artwork = (
    <Animated.View style={[styles.artworkWrap, animatedStyle]}>
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <Circle cx="60" cy="60" r="46" fill={c.primarySoft} fillOpacity={auraOpacity} />
        {(stage === 'blooming' || stage === 'flourishing') && (
          <>
            <Circle cx="26" cy="34" r="3" fill={c.sparkle} />
            <Circle cx="94" cy="38" r="2.5" fill={c.sparkle} />
            <Circle cx="88" cy="86" r="2.5" fill={c.sparkle} />
          </>
        )}
        {stage === 'flourishing' && (
          <Path
            d="M60 12L62.5 19.5L70 22L62.5 24.5L60 32L57.5 24.5L50 22L57.5 19.5L60 12Z"
            fill={c.sparkle}
          />
        )}
        <Path
          d="M59 58C48 36 26 28 22 42C19 54 33 64 55 63C46 68 34 74 37 85C40 94 53 88 59 70Z"
          fill={wingPrimary}
        />
        <Path
          d="M61 58C72 36 94 28 98 42C101 54 87 64 65 63C74 68 86 74 83 85C80 94 67 88 61 70Z"
          fill={wingSecondary}
        />
        <Path
          d="M42 60C42 53 51 53 60 60C69 67 78 67 78 60C78 53 69 53 60 60C51 67 42 67 42 60Z"
          stroke="#FFFDF8"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <Path
          d="M60 44V76"
          stroke={c.text}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Path
          d="M59 45C56 39 52 37 49 37M61 45C64 39 68 37 71 37"
          stroke={c.text}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );

  if (compact) {
    return artwork;
  }

  const info = STAGE_LABELS[stage];
  return (
    <View style={[styles.cardRow, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
      {artwork}
      <View style={styles.textCol}>
        <Text style={[styles.stageTag, { color: c.primary }]}>Butterfly Companion</Text>
        <Text style={[styles.stageTitle, { color: c.text }]}>{info.title}</Text>
        <Text style={[styles.stageSub, { color: c.textSecondary }]}>{info.subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  artworkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  textCol: {
    flex: 1,
  },
  stageTag: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  stageTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  stageSub: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
});
