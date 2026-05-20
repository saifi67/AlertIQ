/**
 * ProgressRing — Circular progress indicator using SVG
 * Shows completion percentage with label in center
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { FontSizes, FontWeights, Fonts } from '@/constants/theme';
import { useEffect } from 'react';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number; // 0-1
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  showPercentage?: boolean;
  style?: ViewStyle;
}

export function ProgressRing({
  progress,
  size = 80,
  strokeWidth = 6,
  color = '#3B82F6',
  trackColor,
  label,
  showPercentage = true,
  style,
}: ProgressRingProps) {
  const { colors } = useTheme();
  const animatedProgress = useSharedValue(0);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  useEffect(() => {
    animatedProgress.value = withTiming(progress, {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, animatedProgress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.value),
  }));

  const percentage = Math.round(progress * 100);
  const bgTrackColor = trackColor || `${colors.border}80`;

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        {/* Background track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={bgTrackColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress arc */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>

      {/* Center content */}
      <View style={[styles.center, { width: size, height: size }]}>
        {showPercentage && (
          <Text
            style={[
              styles.percentage,
              {
                color: colors.textPrimary,
                fontSize: size * 0.22,
              },
            ]}
          >
            {percentage}%
          </Text>
        )}
        {label && (
          <Text
            style={[
              styles.label,
              {
                color: colors.textMuted,
                fontSize: Math.max(8, size * 0.1),
              },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentage: {
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  label: {
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginTop: 1,
  },
});
