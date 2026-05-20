/**
 * MetricCard — Stats card showing big number, label, trend indicator
 * Premium card for dashboard statistics display
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from './GlassCard';
import { AnimatedCounter } from './AnimatedCounter';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

type TrendDirection = 'up' | 'down' | 'flat';

interface MetricCardProps {
  value: number;
  label: string;
  trend?: TrendDirection;
  trendValue?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  color?: string;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  compact?: boolean;
  style?: ViewStyle;
  onPress?: () => void;
}

export function MetricCard({
  value,
  label,
  trend,
  trendValue,
  icon,
  color,
  suffix = '',
  prefix = '',
  decimals = 0,
  compact = false,
  style,
  onPress,
}: MetricCardProps) {
  const { colors } = useTheme();
  const accentColor = color || colors.primary;

  const trendColor =
    trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : colors.textMuted;
  const trendIcon: keyof typeof Ionicons.glyphMap =
    trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : 'remove';

  return (
    <GlassCard
      glowColor={accentColor}
      onPress={onPress}
      style={[compact ? styles.compactCard : styles.card, style]}
    >
      {/* Header row */}
      <View style={styles.header}>
        {icon && (
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: `${accentColor}20` },
            ]}
          >
            <Ionicons name={icon} size={compact ? 16 : 20} color={accentColor} />
          </View>
        )}
        {trend && trendValue && (
          <View style={[styles.trendBadge, { backgroundColor: `${trendColor}15` }]}>
            <Ionicons name={trendIcon} size={12} color={trendColor} />
            <Text style={[styles.trendText, { color: trendColor }]}>
              {trendValue}
            </Text>
          </View>
        )}
      </View>

      {/* Value */}
      <AnimatedCounter
        value={value}
        suffix={suffix}
        prefix={prefix}
        decimals={decimals}
        style={[
          compact ? styles.compactValue : styles.value,
          { color: colors.textPrimary },
        ]}
      />

      {/* Label */}
      <Text
        style={[
          styles.label,
          { color: colors.textSecondary },
          compact && styles.compactLabel,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 160,
  },
  compactCard: {
    minWidth: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    gap: 2,
  },
  trendText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    fontFamily: Fonts.mono,
  },
  value: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
    letterSpacing: -1,
    marginBottom: Spacing.xs,
  },
  compactValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
    letterSpacing: -0.5,
    marginBottom: Spacing.xs,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  compactLabel: {
    fontSize: FontSizes.xs,
  },
});
