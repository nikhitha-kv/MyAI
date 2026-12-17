import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';
import { ButterflyStage } from '@/types';

interface ButterflyCompanionProps {
  stage: ButterflyStage;
  points?: number;
  size?: number;
  compact?: boolean;
}

const STAGE_META: Record<
  ButterflyStage,
  { level: number; title: string; subtitle: string; nextThreshold: number; minPoints: number }
> = {
  initial: {
    level: 1,
    title: 'Sprouting Wings',
    subtitle: 'Every sip, meal & gentle pause helps me grow.',
    minPoints: 0,
    nextThreshold: 15,
  },
  growing: {
    level: 2,
    title: 'Gentle Flutter',
    subtitle: 'Your rhythm is flowing smoothly!',
    minPoints: 15,
    nextThreshold: 50,
  },
  blooming: {
    level: 3,
    title: 'Blooming Balance',
    subtitle: 'Steady care is shining through your days.',
    minPoints: 50,
    nextThreshold: 120,
  },
  flourishing: {
    level: 4,
    title: 'Flourishing Light',
    subtitle: 'Radiant consistency — one calm step at a time!',
    minPoints: 120,
    nextThreshold: 200,
  },
};

export function ButterflyCompanion({
  stage,
  points = 0,
  size = 92,
  compact = false,
}: ButterflyCompanionProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const [cheerText, setCheerText] = useState<string | null>(null);

  const floatY = useSharedValue(0);
  const wingFlap = useSharedValue(1);
  const tapBurst = useSharedValue(1);
  const auraScale = useSharedValue(1);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(3, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    wingFlap.value = withRepeat(
      withSequence(
        withTiming(0.84, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.03, { duration: 750, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    auraScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [floatY, wingFlap, auraScale]);

  const bodyAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.value },
      { scale: tapBurst.value },
      { scaleX: wingFlap.value },
    ],
  }));

  const auraAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: auraScale.value }],
  }));

  const handleInteractiveFlutter = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    tapBurst.set(
      withSequence(
        withSpring(1.18, { damping: 6, stiffness: 220 }),
        withSpring(1, { damping: 10, stiffness: 180 })
      )
    );
    if (!compact) {
      const cheers = [
        'One calm step at a time!',
        'Unnoda rhythm super-aa pogudhu!',
        'Take a gentle breath & smile.',
      ];
      setCheerText(cheers[Math.floor(Math.random() * cheers.length)]);
    }
  };

  const upperWingA =
    stage === 'flourishing'
      ? c.accent
      : stage === 'blooming'
        ? c.primary
        : c.secondary;
  const upperWingB = stage === 'initial' ? c.secondary : c.primary;
  const lowerWing = stage === 'flourishing' ? c.primary : c.tabActive;
  const auraOpacity =
    stage === 'initial' ? 0.16 : stage === 'growing' ? 0.25 : stage === 'blooming' ? 0.35 : 0.45;

  const artwork = (
    <Pressable onPress={handleInteractiveFlutter} style={styles.artHit}>
      <Animated.View style={[styles.auraCircle, { backgroundColor: c.glow }, auraAnimStyle]} />
      <Animated.View style={[styles.artworkWrap, bodyAnimStyle]}>
        <Svg width={size} height={size} viewBox="0 0 140 140" fill="none">
          <Defs>
            <LinearGradient id="cmpWingTop" x1="20" y1="30" x2="70" y2="80" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor={upperWingA} />
              <Stop offset="100%" stopColor={upperWingB} />
            </LinearGradient>
          </Defs>
          <Circle cx="70" cy="72" r="54" fill={c.primarySoft} fillOpacity={auraOpacity} />

          {/* Floating stage sparkles */}
          {stage !== 'initial' && (
            <>
              <Circle cx="24" cy="40" r="3" fill={c.sparkle} />
              <Circle cx="116" cy="44" r="2.8" fill={c.sparkle} />
            </>
          )}
          {(stage === 'blooming' || stage === 'flourishing') && (
            <>
              <Circle cx="30" cy="102" r="2.5" fill={c.sparkle} />
              <Circle cx="110" cy="98" r="3" fill={c.sparkle} />
            </>
          )}

          {/* Lower wings */}
          <Path
            d="M67 74C49 76 36 89 42 103C47 115 64 104 69 83Z"
            fill={lowerWing}
          />
          <Path
            d="M73 74C91 76 104 89 98 103C93 115 76 104 71 83Z"
            fill={lowerWing}
          />

          {/* Upper wings */}
          <Path
            d="M69 69C59 42 32 30 23 47C17 58 32 74 66 73Z"
            fill="url(#cmpWingTop)"
            stroke="#FFFDF8"
            strokeOpacity={0.55}
            strokeWidth="1.2"
          />
          <Path
            d="M71 69C81 42 108 30 117 47C123 58 108 74 74 73Z"
            fill="url(#cmpWingTop)"
            stroke="#FFFDF8"
            strokeOpacity={0.55}
            strokeWidth="1.2"
          />

          {/* Wing veins + spots */}
          <Path
            d="M65 69C52 57 40 48 30 47M65 71C51 65 40 62 30 61M75 69C88 57 100 48 110 47M75 71C89 65 100 62 110 61"
            stroke="#FFFDF8"
            strokeOpacity={0.45}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <Circle cx="35" cy="51" r="2.6" fill={c.sparkle} fillOpacity={0.75} />
          <Circle cx="105" cy="51" r="2.6" fill={c.sparkle} fillOpacity={0.75} />

          {/* Infinity ribbon */}
          <Path
            d="M49 71C49 62 60 62 70 71C80 80 91 80 91 71C91 62 80 62 70 71C60 80 49 80 49 71Z"
            stroke="#FFFDF8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Body & antennae */}
          <Rect x="68" y="57" width="4" height="31" rx="2" fill={c.text} />
          <Circle cx="70" cy="55" r="2.6" fill={c.text} />
          <Path
            d="M69 54C65 47 61 44 58 45M71 54C75 47 79 44 82 45"
            stroke={c.text}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Crown AI crystal sparkle */}
          <Path
            d="M70 22L72.4 30.6L81 33L72.4 35.4L70 44L67.6 35.4L59 33L67.6 30.6L70 22Z"
            fill={c.sparkle}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );

  if (compact) {
    return artwork;
  }

  const meta = STAGE_META[stage];
  const span = Math.max(1, meta.nextThreshold - meta.minPoints);
  const levelPct =
    stage === 'flourishing'
      ? 100
      : Math.max(6, Math.min(100, Math.round(((points - meta.minPoints) / span) * 100)));

  return (
    <View style={[styles.cardRow, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
      {artwork}
      <View style={styles.textCol}>
        <View style={styles.levelBadgeRow}>
          <View style={[styles.levelPill, { backgroundColor: c.primarySoft }]}>
            <Text style={[styles.levelText, { color: c.primary }]}>
              Level {meta.level} • {meta.title}
            </Text>
          </View>
          <Text style={[styles.xpText, { color: c.textSecondary }]}>{points} XP</Text>
        </View>
        <Text style={[styles.stageSub, { color: c.textSecondary }]}>
          {cheerText ?? meta.subtitle}
        </Text>
        <View style={[styles.xpTrack, { backgroundColor: c.chartGrid }]}>
          <View style={[styles.xpFill, { backgroundColor: c.primary, width: `${levelPct}%` }]} />
        </View>
        <Text style={[styles.tapHint, { color: c.textMuted }]}>
          Tap butterfly to flutter • {stage === 'flourishing' ? 'Max bloom reached!' : `${Math.max(0, meta.nextThreshold - points)} XP to next evolution`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  artHit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  auraCircle: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    opacity: 0.45,
  },
  artworkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
  },
  textCol: {
    flex: 1,
    gap: 5,
  },
  levelBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  levelPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '800',
  },
  xpText: {
    fontSize: 12,
    fontWeight: '800',
  },
  stageSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  xpTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 2,
  },
  xpFill: {
    height: 7,
    borderRadius: 999,
  },
  tapHint: {
    fontSize: 11,
  },
});
