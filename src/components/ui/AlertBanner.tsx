/**
 * AlertBanner — Full-width banner sliding in from top
 * Shows active crisis alerts with auto-dismiss and close button
 */

import React, { useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, ViewStyle, Pressable, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { SeverityColors, SeverityLevel, FontSizes, FontWeights, Spacing, BorderRadius } from '@/constants/theme';

interface AlertBannerProps {
  message: string;
  severity?: SeverityLevel;
  visible: boolean;
  onDismiss?: () => void;
  autoDismissMs?: number;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

const SeverityIcons: Record<SeverityLevel, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle',
  low: 'shield-checkmark',
  medium: 'alert-circle',
  high: 'warning',
  critical: 'flame',
  extreme: 'nuclear',
};

export function AlertBanner({
  message,
  severity = 'critical',
  visible,
  onDismiss,
  autoDismissMs = 5000,
  icon,
  style,
}: AlertBannerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-150);
  const opacity = useSharedValue(0);

  const color = SeverityColors[severity];
  const displayIcon = icon || SeverityIcons[severity];

  const dismiss = useCallback(() => {
    onDismiss?.();
  }, [onDismiss]);

  useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
      opacity.value = withTiming(1, { duration: 300 });

      if (autoDismissMs > 0 && onDismiss) {
        const timer = setTimeout(() => {
          onDismiss();
        }, autoDismissMs);
        return () => clearTimeout(timer);
      }
    } else {
      translateY.value = withTiming(-150, { duration: 300 });
      opacity.value = withTiming(0, { duration: 250 });
    }
  }, [visible, autoDismissMs, onDismiss, translateY, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.container,
        animatedStyle,
        {
          paddingTop: insets.top + Spacing.sm,
          backgroundColor: `${color}E6`,
          borderBottomColor: `${color}`,
        },
        style,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <View style={styles.content}>
        <Ionicons name={displayIcon} size={22} color="#FFFFFF" style={styles.icon} />
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
        {onDismiss && (
          <Pressable onPress={dismiss} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="rgba(255,255,255,0.8)" />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    borderBottomWidth: 2,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: Spacing.md,
  },
  message: {
    flex: 1,
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: '#FFFFFF',
    lineHeight: 20,
  },
  closeBtn: {
    marginLeft: Spacing.md,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
});
