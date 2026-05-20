/**
 * GlassCard — Glassmorphic card with border glow effect
 * Premium semi-transparent card with optional colored top border accent
 */

import React, { useCallback } from 'react';
import { StyleSheet, ViewStyle, Pressable, View, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { BorderRadius, Shadows, Spacing } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: string;
  onPress?: () => void;
  noPadding?: boolean;
  accentBorder?: boolean;
}

export function GlassCard({
  children,
  style,
  glowColor,
  onPress,
  noPadding = false,
  accentBorder = false,
}: GlassCardProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
    }
  }, [onPress, scale]);

  const handlePressOut = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    }
  }, [onPress, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surfaceGlass,
      borderColor: glowColor
        ? `${glowColor}40`
        : colors.borderLight,
    },
    glowColor ? Shadows.glow(glowColor) : Shadows.md,
    !noPadding && styles.padding,
    style,
  ];

  const content = (
    <>
      {accentBorder && glowColor && (
        <View style={[styles.accentLine, { backgroundColor: glowColor }]} />
      )}
      {children}
    </>
  );

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[animatedStyle, cardStyle]}
      >
        {content}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View style={[animatedStyle, cardStyle]}>
      {content}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  padding: {
    padding: Spacing.lg,
  },
  accentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
  },
});
