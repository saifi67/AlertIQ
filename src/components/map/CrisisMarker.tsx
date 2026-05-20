/**
 * CrisisMarker — Custom animated marker for crisis locations
 * Severity-colored icon with pulsing animation for active crises
 */

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import { SeverityColors, SeverityLevel, BorderRadius, Shadows } from '@/constants/theme';

interface CrisisMarkerProps {
  crisis: {
    severity: SeverityLevel;
    typeIcon: string;
    isActive?: boolean;
  };
  isSelected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export function CrisisMarker({
  crisis,
  isSelected = false,
  onPress,
  style,
}: CrisisMarkerProps) {
  const color = SeverityColors[crisis.severity];
  const markerSize = isSelected ? 44 : 36;

  return (
    <View style={[styles.container, style]}>
      {/* Pulse ring for active crises */}
      {crisis.isActive && (
        <View style={styles.pulseWrap}>
          <PulseIndicator color={color} size={markerSize * 0.6} active />
        </View>
      )}

      {/* Marker body */}
      <View
        style={[
          styles.marker,
          {
            width: markerSize,
            height: markerSize,
            borderRadius: markerSize / 2,
            backgroundColor: `${color}E6`,
            borderColor: isSelected ? '#FFFFFF' : `${color}`,
            borderWidth: isSelected ? 3 : 2,
          },
          Shadows.glow(color),
        ]}
      >
        <Ionicons
          name={crisis.typeIcon as keyof typeof Ionicons.glyphMap}
          size={isSelected ? 20 : 16}
          color="#FFFFFF"
        />
      </View>

      {/* Pointer triangle */}
      <View
        style={[
          styles.pointer,
          {
            borderTopColor: `${color}E6`,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  pulseWrap: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    zIndex: -1,
  },
  marker: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -2,
  },
});
