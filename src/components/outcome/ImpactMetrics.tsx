/**
 * ImpactMetrics — Before → After metric comparison grid
 * Animated counters showing improvement percentages
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface ImpactMetric {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  beforeValue: number;
  afterValue: number;
  unit: string;
  improvementLabel?: string;
  lowerIsBetter?: boolean;
}

interface ImpactMetricsProps {
  metrics?: ImpactMetric[];
  style?: ViewStyle;
}

const DEFAULT_METRICS: ImpactMetric[] = [
  {
    id: 'congestion',
    name: 'Traffic Congestion',
    icon: 'car',
    beforeValue: 87,
    afterValue: 34,
    unit: '%',
    lowerIsBetter: true,
  },
  {
    id: 'response',
    name: 'Response Time',
    icon: 'timer',
    beforeValue: 28,
    afterValue: 8,
    unit: 'min',
    lowerIsBetter: true,
  },
  {
    id: 'alerted',
    name: 'People Alerted',
    icon: 'people',
    beforeValue: 0,
    afterValue: 45000,
    unit: '',
    lowerIsBetter: false,
  },
  {
    id: 'area',
    name: 'Affected Area',
    icon: 'map',
    beforeValue: 12,
    afterValue: 5,
    unit: 'km²',
    lowerIsBetter: true,
  },
];

function MetricItem({ metric }: { metric: ImpactMetric }) {
  const { colors } = useTheme();

  const improvement = metric.lowerIsBetter
    ? ((metric.beforeValue - metric.afterValue) / metric.beforeValue) * 100
    : ((metric.afterValue - metric.beforeValue) / Math.max(metric.beforeValue, 1)) * 100;
  
  const improvementPositive = improvement > 0;
  const improvementColor = improvementPositive ? '#10B981' : '#EF4444';

  return (
    <GlassCard style={styles.metricCard}>
      {/* Icon + Name */}
      <View style={styles.metricHeader}>
        <Ionicons name={metric.icon} size={18} color={colors.primary} />
        <Text style={[styles.metricName, { color: colors.textPrimary }]}>
          {metric.name}
        </Text>
      </View>

      {/* Before → After */}
      <View style={styles.valuesRow}>
        <View style={styles.valueCol}>
          <Text style={[styles.valueLabel, { color: '#EF4444' }]}>BEFORE</Text>
          <View style={styles.valueRow}>
            <AnimatedCounter
              value={metric.beforeValue}
              style={[styles.valueNum, { color: '#EF4444' }]}
              duration={800}
            />
            <Text style={[styles.valueUnit, { color: colors.textMuted }]}>
              {metric.unit}
            </Text>
          </View>
        </View>

        <Ionicons
          name="arrow-forward"
          size={18}
          color={colors.textMuted}
          style={styles.arrow}
        />

        <View style={styles.valueCol}>
          <Text style={[styles.valueLabel, { color: '#10B981' }]}>AFTER</Text>
          <View style={styles.valueRow}>
            <AnimatedCounter
              value={metric.afterValue}
              style={[styles.valueNum, { color: '#10B981' }]}
              duration={1200}
            />
            <Text style={[styles.valueUnit, { color: colors.textMuted }]}>
              {metric.unit}
            </Text>
          </View>
        </View>
      </View>

      {/* Improvement badge */}
      <View
        style={[
          styles.improvementBadge,
          { backgroundColor: `${improvementColor}15` },
        ]}
      >
        <Ionicons
          name={improvementPositive ? 'trending-up' : 'trending-down'}
          size={14}
          color={improvementColor}
        />
        <Text style={[styles.improvementText, { color: improvementColor }]}>
          {improvementPositive ? '+' : ''}
          {Math.round(improvement)}% {metric.improvementLabel || 'improvement'}
        </Text>
      </View>
    </GlassCard>
  );
}

export function ImpactMetrics({ metrics = DEFAULT_METRICS, style }: ImpactMetricsProps) {
  return (
    <View style={[styles.container, style]}>
      {metrics.map((metric) => (
        <MetricItem key={metric.id} metric={metric} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  metricCard: {},
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  metricName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  valuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  valueCol: {
    flex: 1,
    alignItems: 'center',
  },
  valueLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  valueNum: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  valueUnit: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  arrow: {
    marginHorizontal: Spacing.md,
  },
  improvementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    gap: Spacing.xs,
  },
  improvementText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
});
