/**
 * MapLegend — Floating legend card explaining marker colors and icons
 * Shows severity scale and marker types
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, ViewStyle, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import {
  SeverityColors,
  SeverityLabels,
  SeverityLevel,
  FontSizes,
  FontWeights,
  Spacing,
  BorderRadius,
  Shadows,
} from '@/constants/theme';

interface MapLegendProps {
  style?: ViewStyle;
}

const severityLevels: SeverityLevel[] = ['info', 'low', 'medium', 'high', 'critical', 'extreme'];

export function MapLegend({ style }: MapLegendProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: `${colors.surface}E6`, borderColor: colors.border }, Shadows.md, style]}>
      <Pressable
        onPress={() => setExpanded(!expanded)}
        style={styles.header}
      >
        <Ionicons name="map-outline" size={14} color={colors.textSecondary} />
        <Text style={[styles.headerText, { color: colors.textSecondary }]}>
          Legend
        </Text>
        <Ionicons
          name={expanded ? 'chevron-down' : 'chevron-up'}
          size={14}
          color={colors.textMuted}
        />
      </Pressable>

      {expanded && (
        <View style={styles.content}>
          {/* Severity scale */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            SEVERITY
          </Text>
          {severityLevels.map((level) => (
            <View key={level} style={styles.legendItem}>
              <View
                style={[
                  styles.colorDot,
                  { backgroundColor: SeverityColors[level] },
                ]}
              />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                {SeverityLabels[level]}
              </Text>
            </View>
          ))}

          {/* Route types */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted, marginTop: Spacing.md }]}>
            ROUTES
          </Text>
          <View style={styles.legendItem}>
            <View style={[styles.routeLine, { backgroundColor: '#EF4444', opacity: 0.6 }]}>
              <View style={[styles.routeDash, { backgroundColor: `${colors.surface}E6` }]} />
              <View style={[styles.routeDash, { backgroundColor: `${colors.surface}E6` }]} />
            </View>
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              Original Route
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.routeLine, { backgroundColor: '#10B981' }]} />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              Rerouted Path
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minWidth: 120,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  headerText: {
    flex: 1,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    gap: Spacing.sm,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  routeLine: {
    width: 20,
    height: 3,
    borderRadius: 1.5,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  routeDash: {
    width: 4,
    height: 3,
  },
});
