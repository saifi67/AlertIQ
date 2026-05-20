/**
 * BeforeAfterView — Toggle between before/after crisis states
 * Segmented control with animated transition between views
 */

import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ViewStyle, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import {
  FontSizes,
  FontWeights,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

interface BeforeAfterViewProps {
  beforeContent?: React.ReactNode;
  afterContent?: React.ReactNode;
  renderBefore?: () => React.ReactNode;
  renderAfter?: () => React.ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  style?: ViewStyle;
}

export function BeforeAfterView({
  beforeContent,
  afterContent,
  renderBefore,
  renderAfter,
  beforeLabel = 'Before Crisis',
  afterLabel = 'After Response',
  style,
}: BeforeAfterViewProps) {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<'before' | 'after'>('before');
  const indicatorX = useSharedValue(0);
  const contentOpacity = useSharedValue(1);

  const handleTabChange = useCallback(
    (tab: 'before' | 'after') => {
      if (tab === activeTab) return;

      // Fade out, switch, fade in
      contentOpacity.value = withTiming(0, { duration: 150 }, () => {
        contentOpacity.value = withTiming(1, { duration: 200 });
      });
      indicatorX.value = withTiming(tab === 'before' ? 0 : 1, {
        duration: 250,
        easing: Easing.out(Easing.cubic),
      });
      setActiveTab(tab);
    },
    [activeTab, contentOpacity, indicatorX]
  );

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${indicatorX.value * 50}%` as unknown as number,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const before = beforeContent || renderBefore?.();
  const after = afterContent || renderAfter?.();

  return (
    <View style={[styles.container, style]}>
      {/* Segmented control */}
      <View style={[styles.segmentContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
        {/* Sliding indicator */}
        <Animated.View
          style={[
            styles.indicator,
            indicatorStyle,
            {
              backgroundColor: activeTab === 'before' ? '#EF444430' : '#10B98130',
              borderColor: activeTab === 'before' ? '#EF4444' : '#10B981',
            },
          ]}
        />

        <Pressable
          style={styles.segmentBtn}
          onPress={() => handleTabChange('before')}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  activeTab === 'before'
                    ? '#EF4444'
                    : colors.textMuted,
              },
            ]}
          >
            {beforeLabel}
          </Text>
        </Pressable>

        <Pressable
          style={styles.segmentBtn}
          onPress={() => handleTabChange('after')}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  activeTab === 'after'
                    ? '#10B981'
                    : colors.textMuted,
              },
            ]}
          >
            {afterLabel}
          </Text>
        </Pressable>
      </View>

      {/* Content area */}
      <Animated.View style={[styles.content, contentStyle]}>
        {activeTab === 'before' ? before : after}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  segmentContainer: {
    flexDirection: 'row',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 3,
    position: 'relative',
    marginBottom: Spacing.lg,
  },
  indicator: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    width: '50%',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    zIndex: 1,
  },
  segmentText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    letterSpacing: 0.3,
  },
  content: {
    minHeight: 100,
  },
});
