/**
 * StatsOverview — Horizontal scrollable row of MetricCards
 * Shows top-level dashboard statistics
 */

import React from 'react';
import { StyleSheet, ScrollView, ViewStyle } from 'react-native';
import { MetricCard } from '@/components/ui/MetricCard';
import { Spacing } from '@/constants/theme';

export interface DashboardStats {
  activeCrises: number;
  signalsProcessed: number;
  actionsTaken: number;
  avgResponseTime: number; // in seconds
}

interface StatsOverviewProps {
  stats: DashboardStats;
  style?: ViewStyle;
}

export function StatsOverview({ stats, style }: StatsOverviewProps) {
  const responseTimeFormatted = stats.avgResponseTime < 60
    ? stats.avgResponseTime
    : Math.round(stats.avgResponseTime / 60);
  const responseTimeSuffix = stats.avgResponseTime < 60 ? 's' : 'm';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.container, style]}
      decelerationRate="fast"
      snapToInterval={176} // card width + gap
    >
      <MetricCard
        value={stats.activeCrises}
        label="Active Crises"
        icon="alert-circle"
        color="#EF4444"
        trend={stats.activeCrises > 0 ? 'up' : 'flat'}
        trendValue={stats.activeCrises > 0 ? 'LIVE' : '—'}
        compact
        style={styles.card}
      />
      <MetricCard
        value={stats.signalsProcessed}
        label="Signals"
        icon="pulse"
        color="#06B6D4"
        trend="up"
        trendValue="+24%"
        compact
        style={styles.card}
      />
      <MetricCard
        value={stats.actionsTaken}
        label="Actions Taken"
        icon="flash"
        color="#10B981"
        trend="up"
        trendValue="+12"
        compact
        style={styles.card}
      />
      <MetricCard
        value={responseTimeFormatted}
        label="Avg Response"
        suffix={responseTimeSuffix}
        icon="timer"
        color="#F59E0B"
        trend="down"
        trendValue="-18%"
        compact
        style={styles.card}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  card: {
    width: 160,
  },
});
