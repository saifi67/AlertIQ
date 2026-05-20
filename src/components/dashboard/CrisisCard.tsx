/**
 * CrisisCard — Card for a crisis event
 * Shows crisis info with animated severity-colored border glow
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import {
  SeverityColors,
  SeverityLevel,
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface CrisisData {
  id: string;
  type: string;
  typeIcon: keyof typeof Ionicons.glyphMap;
  title: string;
  location: string;
  severity: SeverityLevel;
  confidence: number; // 0-1
  time: string;
  actionCount: number;
  isActive?: boolean;
}

interface CrisisCardProps {
  crisis: CrisisData;
  onPress?: () => void;
  compact?: boolean;
  style?: ViewStyle;
}

export function CrisisCard({
  crisis,
  onPress,
  compact = false,
  style,
}: CrisisCardProps) {
  const { colors } = useTheme();
  const severityColor = SeverityColors[crisis.severity];

  return (
    <GlassCard
      onPress={onPress}
      glowColor={severityColor}
      accentBorder
      style={[compact ? styles.compactCard : styles.card, style]}
    >
      {/* Top row: Type icon + Title + Severity */}
      <View style={styles.topRow}>
        <View style={[styles.typeIcon, { backgroundColor: `${severityColor}20` }]}>
          <Ionicons name={crisis.typeIcon} size={20} color={severityColor} />
        </View>
        <View style={styles.titleCol}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {crisis.title}
          </Text>
          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={12}
              color={colors.textMuted}
            />
            <Text
              style={[styles.location, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {crisis.location}
            </Text>
          </View>
        </View>
        {!compact && (
          <ProgressRing
            progress={crisis.confidence}
            size={44}
            strokeWidth={3}
            color={severityColor}
            showPercentage
          />
        )}
      </View>

      {/* Bottom row: Severity badge + Time + Actions */}
      <View style={styles.bottomRow}>
        <SeverityBadge
          severity={crisis.severity}
          size="sm"
          pulsing={crisis.severity === 'critical' || crisis.severity === 'extreme'}
        />

        <View style={styles.metaRow}>
          {crisis.isActive && (
            <PulseIndicator color={severityColor} size={5} active />
          )}
          <Ionicons
            name="time-outline"
            size={12}
            color={colors.textMuted}
            style={styles.metaIcon}
          />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {crisis.time}
          </Text>

          <Ionicons
            name="flash-outline"
            size={12}
            color={colors.textMuted}
            style={styles.metaIcon}
          />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {crisis.actionCount} actions
          </Text>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  compactCard: {
    marginBottom: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    marginHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  title: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  location: {
    fontSize: FontSizes.sm,
    flex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaIcon: {
    marginLeft: Spacing.sm,
  },
  metaText: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    letterSpacing: 0.3,
  },
});
