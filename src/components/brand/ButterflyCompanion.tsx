import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { ButterflyStage, CompanionMood } from '@/types';

interface ButterflyCompanionProps {
  stage: ButterflyStage;
  points?: number;
  size?: number;
  compact?: boolean;
  mood?: CompanionMood;
  reducedMotion?: boolean;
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

const CHEER_MESSAGES: Record<CompanionMood, string[]> = {
  idle: [
    "I'm right here with you.",
    'One calm step at a time.',
    'Ready whenever you are.',
  ],
  thinking: ['Putting your day together...', 'Checking your rhythm...'],
  talking: ['Always happy to help!', 'Listening closely.'],
  happy: ['You are doing wonderfully!', 'Love this steady rhythm!'],
  encouraging: ['No rush at all — small steps count.', 'Be gentle with yourself today.'],
  reminding: ['A tiny check-in for you.', 'Just a soft nudge!'],
  sleeping: ['Resting peacefully...', 'Wishing you a calm night.'],
  celebrating: ['Yay! Look at you shine!', 'Celebration wings activated!'],
};

export function ButterflyCompanion({
  stage,
  points = 0,
  size = 92,
  compact = false,
  mood = 'idle',
  reducedMotion: reducedMotionProp,
}: ButterflyCompanionProps) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const storeReducedMotion = useMyAIStore((s) => s.profile?.reducedMotion ?? false);
  const reducedMotion = reducedMotionProp ?? storeReducedMotion;
  const [cheerText, setCheerText] = useState<string | null>(null);

  const floatY = useSharedValue(0);
  const wingFlap = useSharedValue(1);
  const tapBurst = useSharedValue(1);
  const auraScale = useSharedValue(1);
  const tiltDeg = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(floatY);
      cancelAnimation(wingFlap);
      cancelAnimation(auraScale);
      cancelAnimation(tiltDeg);
      floatY.set(0);
      wingFlap.set(1);
      auraScale.set(1);
      tiltDeg.set(0);
      return;
    }

    if (mood === 'sleeping') {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-2, { duration: 2600, easing: Easing.inOut(Easing.ease) }),
            withTiming(2, { duration: 2600, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      wingFlap.set(
        withRepeat(
          withSequence(
            withTiming(0.92, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.99, { duration: 2000, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      tiltDeg.set(withTiming(-4, { duration: 800 }));
    } else if (mood === 'thinking') {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
            withTiming(2, { duration: 1100, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      wingFlap.set(
        withRepeat(
          withSequence(
            withTiming(0.88, { duration: 500, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.02, { duration: 500, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      tiltDeg.set(
        withRepeat(
          withSequence(
            withTiming(-5, { duration: 900, easing: Easing.inOut(Easing.ease) }),
            withTiming(5, { duration: 900, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
    } else if (mood === 'celebrating' || mood === 'happy') {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-8, { duration: 700, easing: Easing.inOut(Easing.ease) }),
            withTiming(2, { duration: 700, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      wingFlap.set(
        withRepeat(
          withSequence(
            withTiming(0.76, { duration: 360, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.07, { duration: 360, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      tiltDeg.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 500, easing: Easing.inOut(Easing.ease) }),
            withTiming(4, { duration: 500, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
    } else if (mood === 'talking' || mood === 'reminding') {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 950, easing: Easing.inOut(Easing.ease) }),
            withTiming(2, { duration: 950, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      wingFlap.set(
        withRepeat(
          withSequence(
            withTiming(0.8, { duration: 480, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.05, { duration: 480, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      tiltDeg.set(withTiming(mood === 'reminding' ? 3 : 0, { duration: 400 }));
    } else {
      // idle & encouraging
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
            withTiming(3, { duration: 1800, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      wingFlap.set(
        withRepeat(
          withSequence(
            withTiming(0.84, { duration: 750, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.03, { duration: 750, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      tiltDeg.set(withTiming(0, { duration: 400 }));
    }

    auraScale.set(
      withRepeat(
        withSequence(
          withTiming(mood === 'celebrating' ? 1.16 : 1.08, {
            duration: mood === 'thinking' ? 1100 : 2200,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(0.95, {
            duration: mood === 'thinking' ? 1100 : 2200,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        true
      )
    );
  }, [mood, reducedMotion, floatY, wingFlap, auraScale, tiltDeg]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.get() },
      { scale: tapBurst.get() },
      { rotate: `${tiltDeg.get()}deg` },
    ],
  }));

  const wingStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: wingFlap.get() }],
  }));

  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: auraScale.get() }],
  }));

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (!reducedMotion) {
      tapBurst.set(
        withSequence(
          withSpring(1.16, { damping: 8, stiffness: 260 }),
          withSpring(1, { damping: 12, stiffness: 180 })
        )
      );
    }
    const pool = CHEER_MESSAGES[mood] ?? CHEER_MESSAGES.idle;
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? pool[0]!;
    setCheerText(picked);
    setTimeout(() => setCheerText(null), 2600);
  };

  const upperWingA = stage === 'initial' ? c.primarySoft : c.primary;
  const upperWingB = stage === 'flourishing' ? c.secondary : c.accent;
  const lowerWing = stage === 'blooming' || stage === 'flourishing' ? c.secondary : c.primary;
  const auraOpacity =
    mood === 'celebrating' ? 0.6 : mood === 'thinking' ? 0.5 : mood === 'sleeping' ? 0.2 : 0.42;

  const artwork = (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`MyAI butterfly companion, ${mood} mood`}
      style={[styles.artWrap, { width: size, height: size }]}
    >
      <Animated.View
        style={[
          styles.auraCircle,
          auraStyle,
          {
            width: size * 0.9,
            height: size * 0.9,
            borderRadius: size * 0.45,
            backgroundColor: mood === 'celebrating' ? c.accentSoft : c.primarySoft,
            opacity: auraOpacity,
          },
        ]}
      />
      <Animated.View style={[containerStyle, wingStyle]}>
        <Svg width={size} height={size} viewBox="0 0 140 140" fill="none">
          <Defs>
            <LinearGradient id="cmpWingTop" x1="20" y1="30" x2="70" y2="80" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor={upperWingA} />
              <Stop offset="100%" stopColor={upperWingB} />
            </LinearGradient>
          </Defs>
          <Circle cx="70" cy="72" r="54" fill={c.primarySoft} fillOpacity={auraOpacity} />

          {/* Floating stage & mood sparkles */}
          {(stage !== 'initial' || mood === 'happy' || mood === 'celebrating' || mood === 'thinking') && (
            <>
              <Circle cx="24" cy="40" r="3" fill={c.sparkle} />
              <Circle cx="116" cy="44" r="2.8" fill={c.sparkle} />
            </>
          )}
          {(stage === 'blooming' || stage === 'flourishing' || mood === 'celebrating') && (
            <>
              <Circle cx="30" cy="102" r="2.5" fill={c.sparkle} />
              <Circle cx="110" cy="98" r="3" fill={c.sparkle} />
              <Circle cx="46" cy="24" r="2" fill={c.secondary} />
              <Circle cx="94" cy="24" r="2" fill={c.accent} />
            </>
          )}

          {/* Lower wings */}
          <Path d="M67 74C49 76 36 89 42 103C47 115 64 104 69 83Z" fill={lowerWing} />
          <Path d="M73 74C91 76 104 89 98 103C93 115 76 104 71 83Z" fill={lowerWing} />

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
          <Circle cx="35" cy="51" r="2.6" fill={c.sparkle} fillOpacity={0.8} />
          <Circle cx="105" cy="51" r="2.6" fill={c.sparkle} fillOpacity={0.8} />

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

          {/* Crown AI crystal sparkle (dimmer when sleeping) */}
          <Path
            d="M70 22L72.4 30.6L81 33L72.4 35.4L70 44L67.6 35.4L59 33L67.6 30.6L70 22Z"
            fill={mood === 'sleeping' ? c.sleep : c.sparkle}
            fillOpacity={mood === 'sleeping' ? 0.65 : 1}
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );

  if (compact) {
    return artwork;
  }

  const meta = STAGE_META[stage];
  const progressInStage = Math.min(
    1,
    Math.max(0.08, (points - meta.minPoints) / Math.max(1, meta.nextThreshold - meta.minPoints))
  );

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.row}>
        {artwork}
        <View style={styles.info}>
          <View style={styles.badgeRow}>
            <View style={[styles.levelBadge, { backgroundColor: c.primarySoft }]}>
              <Text style={[styles.levelText, { color: c.primary }]}>Lv.{meta.level}</Text>
            </View>
            <Text style={[styles.title, { color: c.text }]}>{meta.title}</Text>
          </View>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            {cheerText ?? meta.subtitle}
          </Text>
          <View style={[styles.xpTrack, { backgroundColor: c.surfaceTint }]}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.round(progressInStage * 100)}%`, backgroundColor: c.primary },
              ]}
            />
          </View>
          <Text style={[styles.points, { color: c.textMuted }]}>
            {points} care points • Tap butterfly to say hi
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  auraCircle: {
    position: 'absolute',
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  xpTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
  },
  points: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
