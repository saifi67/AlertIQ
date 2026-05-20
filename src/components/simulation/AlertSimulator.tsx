/**
 * AlertSimulator — Simulated alert being sent to citizens
 * Shows progress, count of people reached, expanding circle animation
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  type SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface AlertData {
  message: string;
  targetCount: number;
  reachedCount: number;
  progress: number; // 0-1
  severity?: string;
}

interface AlertSimulatorProps {
  alertData: AlertData;
  style?: ViewStyle;
}

export function AlertSimulator({
  alertData,
  style,
}: AlertSimulatorProps) {
  const { colors } = useTheme();
  const progressAnim = useSharedValue(0);
  const ring1 = useSharedValue(0.2);
  const ring1Opacity = useSharedValue(0.4);
  const ring2 = useSharedValue(0.2);
  const ring2Opacity = useSharedValue(0.3);
  const ring3 = useSharedValue(0.2);
  const ring3Opacity = useSharedValue(0.2);

  useEffect(() => {
    progressAnim.value = withTiming(alertData.progress, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });

    // Expanding circle animations
    ring1.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    ring1Opacity.value = withRepeat(
      withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );

    ring2.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 600 }),
        withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
    ring2Opacity.value = withRepeat(
      withSequence(
        withTiming(0.3, { duration: 600 }),
        withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );

    ring3.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 1200 }),
        withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
    ring3Opacity.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 1200 }),
        withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
  }, [alertData.progress, progressAnim, ring1, ring1Opacity, ring2, ring2Opacity, ring3, ring3Opacity]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value * 100}%` as unknown as number,
  }));

  const makeRingStyle = (scale: SharedValue<number>, opacity: SharedValue<number>) =>
    useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    }));

  const ring1Style = makeRingStyle(ring1, ring1Opacity);
  const ring2Style = makeRingStyle(ring2, ring2Opacity);
  const ring3Style = makeRingStyle(ring3, ring3Opacity);

  const percentage = Math.round(alertData.progress * 100);

  return (
    <GlassCard glowColor="#F59E0B" accentBorder style={style}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="notifications" size={20} color="#F59E0B" />
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Alert Broadcasting
        </Text>
        <Text style={[styles.percentage, { color: '#F59E0B' }]}>
          {percentage}%
        </Text>
      </View>

      {/* Expanding circles visualization */}
      <View style={styles.circleContainer}>
        <Animated.View style={[styles.ring, ring3Style, { borderColor: '#F59E0B' }]} />
        <Animated.View style={[styles.ring, ring2Style, { borderColor: '#F59E0B' }]} />
        <Animated.View style={[styles.ring, ring1Style, { borderColor: '#F59E0B' }]} />
        <View style={[styles.centerDot, { backgroundColor: '#F59E0B' }]}>
          <Ionicons name="radio-outline" size={24} color="#FFFFFF" />
        </View>
      </View>

      {/* Alert message */}
      <View style={[styles.messageBox, { backgroundColor: `${colors.warning}10`, borderColor: `${colors.warning}30` }]}>
        <Text style={[styles.messageText, { color: colors.textSecondary }]}>
          "{alertData.message}"
        </Text>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <AnimatedCounter
            value={alertData.reachedCount}
            style={[styles.statValue, { color: colors.textPrimary }]}
          />
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            People Reached
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {alertData.targetCount.toLocaleString()}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            Target
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[styles.progressFill, progressStyle, { backgroundColor: '#F59E0B' }]}
        />
      </View>
    </GlassCard>
  );
}

const RING_SIZE = 100;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    flex: 1,
  },
  percentage: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  circleContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  ring: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 2,
  },
  centerDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBox: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  messageText: {
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
    lineHeight: 20,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
