/**
 * SignalSourceIndicator — Row of source icons with active/inactive status
 * Shows connected data sources with live status
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  FontSizes,
  FontWeights,
  Spacing,
  BorderRadius,
} from '@/constants/theme';
import { SignalSourceInfo, SignalSource } from '@/constants/crisisTypes';

export type SourceStatus = Record<SignalSource, boolean>;

interface SignalSourceIndicatorProps {
  sourceStatus: Partial<SourceStatus>;
  style?: ViewStyle;
}

export function SignalSourceIndicator({
  sourceStatus,
  style,
}: SignalSourceIndicatorProps) {
  const { colors } = useTheme();

  const sources = Object.entries(SignalSourceInfo) as [
    SignalSource,
    (typeof SignalSourceInfo)[SignalSource],
  ][];

  const activeCount = Object.values(sourceStatus).filter(Boolean).length;
  const totalCount = sources.length;

  return (
    <GlassCard style={[styles.container, style]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <PulseIndicator
            color={activeCount === totalCount ? '#10B981' : '#F59E0B'}
            size={5}
            active
          />
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Signal Sources
          </Text>
        </View>
        <Text style={[styles.headerCount, { color: colors.textMuted }]}>
          {activeCount}/{totalCount} Active
        </Text>
      </View>

      {/* Source icons row */}
      <View style={styles.sourcesRow}>
        {sources.map(([key, info]) => {
          const isActive = sourceStatus[key] ?? false;
          return (
            <View key={key} style={styles.sourceItem}>
              <View
                style={[
                  styles.sourceIcon,
                  {
                    backgroundColor: isActive
                      ? `${info.color}20`
                      : `${colors.textMuted}10`,
                    borderColor: isActive
                      ? `${info.color}40`
                      : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={info.icon as keyof typeof Ionicons.glyphMap}
                  size={18}
                  color={isActive ? info.color : colors.textMuted}
                />
                {/* Status dot */}
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isActive ? '#10B981' : colors.textMuted,
                      borderColor: colors.surface,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.sourceLabel,
                  {
                    color: isActive ? colors.textSecondary : colors.textMuted,
                  },
                ]}
                numberOfLines={1}
              >
                {info.label}
              </Text>
            </View>
          );
        })}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerCount: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  sourcesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  sourceItem: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sourceIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  statusDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  sourceLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    maxWidth: 60,
    textAlign: 'center',
  },
});
