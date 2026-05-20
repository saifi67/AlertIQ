/**
 * SeverityBadge — Color-coded severity indicator pill
 * Shows severity level with matching icon and color
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SeverityColors, SeverityLabels, SeverityLevel, FontSizes, FontWeights, BorderRadius, Spacing } from '@/constants/theme';
import { PulseIndicator } from './PulseIndicator';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  size?: 'sm' | 'md' | 'lg';
  pulsing?: boolean;
  style?: ViewStyle;
  showLabel?: boolean;
}

const SeverityIcons: Record<SeverityLevel, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle',
  low: 'shield-checkmark',
  medium: 'alert-circle',
  high: 'warning',
  critical: 'flame',
  extreme: 'nuclear',
};

const SizeConfig = {
  sm: { paddingH: 6, paddingV: 2, fontSize: FontSizes.xs, iconSize: 10, dotSize: 6 },
  md: { paddingH: 10, paddingV: 4, fontSize: FontSizes.sm, iconSize: 13, dotSize: 8 },
  lg: { paddingH: 14, paddingV: 6, fontSize: FontSizes.md, iconSize: 16, dotSize: 10 },
};

export function SeverityBadge({
  severity,
  size = 'md',
  pulsing = false,
  style,
  showLabel = true,
}: SeverityBadgeProps) {
  const color = SeverityColors[severity];
  const label = SeverityLabels[severity];
  const icon = SeverityIcons[severity];
  const config = SizeConfig[size];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: `${color}20`,
          borderColor: `${color}50`,
          paddingHorizontal: config.paddingH,
          paddingVertical: config.paddingV,
        },
        style,
      ]}
    >
      {pulsing ? (
        <PulseIndicator color={color} size={config.dotSize} active />
      ) : (
        <Ionicons name={icon} size={config.iconSize} color={color} />
      )}
      {showLabel && (
        <Text
          style={[
            styles.label,
            {
              color,
              fontSize: config.fontSize,
              marginLeft: pulsing ? config.dotSize : 4,
            },
          ]}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: FontWeights.semibold,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
