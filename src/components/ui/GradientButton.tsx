/**
 * GradientButton — Premium gradient button with press animation & haptic feedback
 * Supports primary, danger, and success variants with loading state
 */

import React, { useCallback } from 'react';
import { StyleSheet, Text, ViewStyle, ActivityIndicator, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { Gradients, FontSizes, FontWeights, BorderRadius, Spacing, Shadows } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ButtonVariant = 'primary' | 'danger' | 'success' | 'accent' | 'warning';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  style?: ViewStyle;
}

const VariantColors: Record<ButtonVariant, readonly [string, string]> = {
  primary: Gradients.primary,
  danger: Gradients.danger,
  success: Gradients.success,
  accent: Gradients.accent,
  warning: Gradients.warning,
};

const SizeConfig = {
  sm: { paddingH: 14, paddingV: 8, fontSize: FontSizes.sm, iconSize: 14 },
  md: { paddingH: 20, paddingV: 12, fontSize: FontSizes.md, iconSize: 18 },
  lg: { paddingH: 28, paddingV: 16, fontSize: FontSizes.lg, iconSize: 22 },
};

export function GradientButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  size = 'md',
  fullWidth = false,
  style,
}: GradientButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const config = SizeConfig[size];
  const gradientColors = VariantColors[variant];

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 400 });
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  }, [scale]);

  const handlePress = useCallback(async () => {
    if (disabled || loading) return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Haptics not available
    }
    onPress();
  }, [disabled, loading, onPress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      style={[
        animatedStyle,
        styles.button,
        {
          backgroundColor: gradientColors[0],
          paddingHorizontal: config.paddingH,
          paddingVertical: config.paddingV,
          opacity: disabled ? 0.5 : 1,
        },
        fullWidth && styles.fullWidth,
        Shadows.glow(gradientColors[0]),
        style,
      ]}
    >
      {/* Gradient overlay using a View with lower color */}
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.gradientOverlay,
          { backgroundColor: gradientColors[1] },
        ]}
      />

      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <View style={styles.content}>
          {icon && (
            <Ionicons
              name={icon}
              size={config.iconSize}
              color="#FFFFFF"
              style={styles.iconLeft}
            />
          )}
          <Text style={[styles.title, { fontSize: config.fontSize }]}>
            {title}
          </Text>
          {iconRight && (
            <Ionicons
              name={iconRight}
              size={config.iconSize}
              color="#FFFFFF"
              style={styles.iconRight}
            />
          )}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    minHeight: 44,
  },
  fullWidth: {
    width: '100%',
  },
  gradientOverlay: {
    borderRadius: BorderRadius.md,
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontWeight: FontWeights.semibold,
    letterSpacing: 0.3,
  },
  iconLeft: {
    marginRight: Spacing.sm,
  },
  iconRight: {
    marginLeft: Spacing.sm,
  },
});
