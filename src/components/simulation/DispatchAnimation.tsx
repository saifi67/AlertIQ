/**
 * DispatchAnimation — Animated emergency vehicle dispatch visualization
 * Shows unit name, status progress bar, ETA countdown
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface DispatchData {
  unitName: string;
  unitType: 'rescue' | 'fire' | 'police' | 'ambulance';
  status: 'dispatched' | 'en_route' | 'on_scene' | 'completed';
  progress: number; // 0-1
  eta: string;
  distance?: string;
}

interface DispatchAnimationProps {
  dispatchData: DispatchData;
  style?: ViewStyle;
}

const UnitConfig: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  rescue: { icon: 'medkit', color: '#EF4444' },
  fire: { icon: 'flame', color: '#F97316' },
  police: { icon: 'shield', color: '#3B82F6' },
  ambulance: { icon: 'medical', color: '#10B981' },
};

const StatusLabels: Record<string, string> = {
  dispatched: 'DISPATCHED',
  en_route: 'EN ROUTE',
  on_scene: 'ON SCENE',
  completed: 'COMPLETED',
};

export function DispatchAnimation({
  dispatchData,
  style,
}: DispatchAnimationProps) {
  const { colors } = useTheme();
  const config = UnitConfig[dispatchData.unitType] || UnitConfig.rescue;
  const progressWidth = useSharedValue(0);
  const vehiclePulse = useSharedValue(1);
  const vehicleX = useSharedValue(0);

  useEffect(() => {
    progressWidth.value = withTiming(dispatchData.progress, {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    });

    if (dispatchData.status === 'en_route') {
      vehiclePulse.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        false
      );
      vehicleX.value = withRepeat(
        withSequence(
          withTiming(3, { duration: 300 }),
          withTiming(-3, { duration: 300 }),
          withTiming(0, { duration: 200 })
        ),
        -1,
        false
      );
    } else {
      vehiclePulse.value = 1;
      vehicleX.value = 0;
    }
  }, [dispatchData.progress, dispatchData.status, progressWidth, vehiclePulse, vehicleX]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value * 100}%` as unknown as number,
  }));

  const vehicleStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: vehiclePulse.value },
      { translateX: vehicleX.value },
    ],
  }));

  const isActive = dispatchData.status === 'dispatched' || dispatchData.status === 'en_route';

  return (
    <GlassCard
      glowColor={isActive ? config.color : undefined}
      accentBorder={isActive}
      style={style}
    >
      <View style={styles.header}>
        {/* Vehicle icon */}
        <Animated.View
          style={[
            styles.vehicleIcon,
            { backgroundColor: `${config.color}20` },
            vehicleStyle,
          ]}
        >
          <Ionicons name={config.icon} size={22} color={config.color} />
        </Animated.View>

        <View style={styles.headerText}>
          <Text style={[styles.unitName, { color: colors.textPrimary }]}>
            {dispatchData.unitName}
          </Text>
          <View style={styles.statusRow}>
            {isActive && (
              <PulseIndicator color={config.color} size={5} active />
            )}
            <Text style={[styles.statusText, { color: config.color }]}>
              {StatusLabels[dispatchData.status]}
            </Text>
          </View>
        </View>

        {/* ETA */}
        <View style={styles.etaContainer}>
          <Text style={[styles.etaLabel, { color: colors.textMuted }]}>ETA</Text>
          <Text style={[styles.etaValue, { color: colors.textPrimary }]}>
            {dispatchData.eta}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <Animated.View
            style={[
              styles.progressFill,
              progressStyle,
              { backgroundColor: config.color },
            ]}
          />
          {/* Glow on progress edge */}
          <Animated.View
            style={[
              styles.progressGlow,
              progressStyle,
              {
                backgroundColor: config.color,
                shadowColor: config.color,
                shadowOpacity: 0.8,
                shadowRadius: 8,
              },
            ]}
          />
        </View>
        <View style={styles.progressLabels}>
          <Text style={[styles.progressText, { color: colors.textMuted }]}>
            {Math.round(dispatchData.progress * 100)}%
          </Text>
          {dispatchData.distance && (
            <Text style={[styles.progressText, { color: colors.textMuted }]}>
              {dispatchData.distance}
            </Text>
          )}
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  vehicleIcon: {
    width: 46,
    height: 46,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  unitName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  statusText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  etaContainer: {
    alignItems: 'center',
  },
  etaLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    letterSpacing: 0.5,
  },
  etaValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  progressContainer: {
    marginTop: Spacing.xs,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressGlow: {
    position: 'absolute',
    top: 0,
    height: '100%',
    width: 4,
    right: 0,
    borderRadius: 2,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  progressText: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
  },
});
