/**
 * LoadingShimmer — Skeleton loading animation
 * Animated shimmer gradient effect for content placeholders
 */

import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { BorderRadius } from '@/constants/theme';

interface LoadingShimmerProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function LoadingShimmer({
  width = '100%',
  height = 20,
  borderRadius = BorderRadius.sm,
  style,
}: LoadingShimmerProps) {
  const { colors } = useTheme();
  const shimmerPosition = useSharedValue(0);

  useEffect(() => {
    shimmerPosition.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.linear }),
      -1,
      false
    );
  }, [shimmerPosition]);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      shimmerPosition.value,
      [0, 0.5, 1],
      [0.3, 0.7, 0.3]
    ),
  }));

  return (
    <Animated.View
      style={[
        styles.shimmer,
        shimmerStyle,
        {
          width: width as number,
          height,
          borderRadius,
          backgroundColor: colors.surfaceElevated,
        },
        style,
      ]}
    />
  );
}

/** Preset shimmer layouts */
export function ShimmerCard({ style }: { style?: ViewStyle }) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.cardHeader}>
        <LoadingShimmer width={40} height={40} borderRadius={BorderRadius.sm} />
        <View style={styles.cardHeaderText}>
          <LoadingShimmer width="60%" height={14} />
          <LoadingShimmer width="40%" height={10} style={styles.mt} />
        </View>
      </View>
      <LoadingShimmer width="100%" height={12} style={styles.mt} />
      <LoadingShimmer width="80%" height={12} style={styles.mt} />
      <LoadingShimmer width="50%" height={12} style={styles.mt} />
    </View>
  );
}

export function ShimmerList({ count = 3, style }: { count?: number; style?: ViewStyle }) {
  return (
    <View style={style}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.listItem}>
          <LoadingShimmer width={36} height={36} borderRadius={18} />
          <View style={styles.listItemText}>
            <LoadingShimmer width="70%" height={14} />
            <LoadingShimmer width="45%" height={10} style={styles.mt} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shimmer: {},
  card: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  mt: {
    marginTop: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  listItemText: {
    flex: 1,
    marginLeft: 12,
  },
});
