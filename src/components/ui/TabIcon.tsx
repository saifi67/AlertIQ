/**
 * TabIcon — Custom tab bar icon with notification badge
 * Animated icon with badge count for tab navigation
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { FontSizes, FontWeights, BorderRadius } from '@/constants/theme';

interface TabIconProps {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
  badgeCount?: number;
  size?: number;
  style?: ViewStyle;
}

export function TabIcon({
  name,
  color,
  focused,
  badgeCount,
  size = 24,
  style,
}: TabIconProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const badgeScale = useSharedValue(0);

  useEffect(() => {
    if (focused) {
      scale.value = withSequence(
        withSpring(1.2, { damping: 10, stiffness: 400 }),
        withSpring(1, { damping: 12, stiffness: 300 })
      );
    }
  }, [focused, scale]);

  useEffect(() => {
    if (badgeCount && badgeCount > 0) {
      badgeScale.value = withSpring(1, { damping: 12, stiffness: 300 });
    } else {
      badgeScale.value = withTiming(0, { duration: 200 });
    }
  }, [badgeCount, badgeScale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const showBadge = badgeCount !== undefined && badgeCount > 0;
  const badgeText = badgeCount && badgeCount > 99 ? '99+' : String(badgeCount || '');

  return (
    <View style={[styles.container, style]}>
      <Animated.View style={iconAnimatedStyle}>
        <Ionicons name={name} size={size} color={color} />
      </Animated.View>

      {/* Focus indicator dot */}
      {focused && (
        <View style={[styles.focusDot, { backgroundColor: color }]} />
      )}

      {/* Badge */}
      {showBadge && (
        <Animated.View
          style={[
            styles.badge,
            badgeAnimatedStyle,
            {
              backgroundColor: colors.danger,
              minWidth: badgeText.length > 1 ? 20 : 16,
            },
          ]}
        >
          <Text style={styles.badgeText}>{badgeText}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
  },
  focusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -6,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    lineHeight: 14,
  },
});
