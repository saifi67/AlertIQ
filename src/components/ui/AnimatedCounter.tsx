/**
 * AnimatedCounter — Number that counts up/down smoothly
 * Animates from previous to new value with configurable duration
 */

import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, Text, TextStyle, View, Platform, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { FontSizes, FontWeights, Fonts } from '@/constants/theme';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  style?: StyleProp<TextStyle>;
  mono?: boolean;
}

export function AnimatedCounter({
  value,
  duration = 1200,
  suffix = '',
  prefix = '',
  decimals = 0,
  style,
  mono = true,
}: AnimatedCounterProps) {
  const { colors } = useTheme();
  const [displayValue, setDisplayValue] = useState(value);
  const animatedValue = useSharedValue(0);

  const updateDisplay = useCallback((v: number) => {
    setDisplayValue(v);
  }, []);

  useEffect(() => {
    const startValue = animatedValue.value;
    const endValue = value;

    // Use a simple approach: animate from 0 to 1 and interpolate
    animatedValue.value = 0;

    const steps = Math.min(60, duration / 16);
    let step = 0;

    const interval = setInterval(() => {
      step++;
      const progress = step / steps;
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(
        (startValue + (endValue - startValue) * eased) * Math.pow(10, decimals)
      ) / Math.pow(10, decimals);
      setDisplayValue(current);

      if (step >= steps) {
        setDisplayValue(endValue);
        clearInterval(interval);
      }
    }, duration / steps);

    animatedValue.value = value;

    return () => clearInterval(interval);
  }, [value, duration, decimals, animatedValue]);

  const formattedValue = decimals > 0
    ? displayValue.toFixed(decimals)
    : displayValue.toLocaleString();

  return (
    <Text
      style={[
        styles.counter,
        {
          color: colors.textPrimary,
          fontFamily: mono ? Fonts.mono : Fonts.sans,
        },
        style,
      ]}
    >
      {prefix}{formattedValue}{suffix}
    </Text>
  );
}

const styles = StyleSheet.create({
  counter: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.bold,
    letterSpacing: -0.5,
  },
});
