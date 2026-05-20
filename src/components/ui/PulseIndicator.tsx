/**
 * PulseIndicator — Animated pulsing dot for live/active status
 * Uses reanimated for smooth concentric ring expansion
 */

import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

interface PulseIndicatorProps {
  color?: string;
  size?: number;
  active?: boolean;
  style?: ViewStyle;
}

export function PulseIndicator({
  color = '#10B981',
  size = 10,
  active = true,
  style,
}: PulseIndicatorProps) {
  const ring1Scale = useSharedValue(1);
  const ring1Opacity = useSharedValue(0.6);
  const ring2Scale = useSharedValue(1);
  const ring2Opacity = useSharedValue(0.4);

  useEffect(() => {
    if (active) {
      // Ring 1
      ring1Scale.value = withRepeat(
        withTiming(2.5, { duration: 1500, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      ring1Opacity.value = withRepeat(
        withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      // Ring 2 (delayed)
      ring2Scale.value = withDelay(
        500,
        withRepeat(
          withTiming(2.5, { duration: 1500, easing: Easing.out(Easing.ease) }),
          -1,
          false
        )
      );
      ring2Opacity.value = withDelay(
        500,
        withRepeat(
          withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
          -1,
          false
        )
      );
    } else {
      ring1Scale.value = 1;
      ring1Opacity.value = 0;
      ring2Scale.value = 1;
      ring2Opacity.value = 0;
    }
  }, [active, ring1Scale, ring1Opacity, ring2Scale, ring2Opacity]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: ring1Opacity.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: ring2Opacity.value,
  }));

  return (
    <View style={[{ width: size * 3, height: size * 3, alignItems: 'center', justifyContent: 'center' }, style]}>
      {active && (
        <>
          <Animated.View
            style={[
              styles.ring,
              ring1Style,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: color,
                position: 'absolute',
              },
            ]}
          />
          <Animated.View
            style={[
              styles.ring,
              ring2Style,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: color,
                position: 'absolute',
              },
            ]}
          />
        </>
      )}
      <View
        style={[
          styles.dot,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  dot: {},
});
