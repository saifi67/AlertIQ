/**
 * CrisisMapView — Full map component with crisis markers
 * Dark styled map centered on Islamabad with severity-colored markers
 */

import React, { useRef, useCallback } from 'react';
import { StyleSheet, View, ViewStyle, Text } from 'react-native';
import MapView, { Marker, Callout, PROVIDER_GOOGLE } from 'react-native-maps';
import { useTheme } from '@/hooks/useTheme';
import { MapDefaults, SeverityColors, SeverityLevel, FontSizes, FontWeights, Spacing, BorderRadius } from '@/constants/theme';
import { CrisisMarker } from './CrisisMarker';
import { MapLegend } from './MapLegend';

export interface MapCrisis {
  id: string;
  title: string;
  location: string;
  latitude: number;
  longitude: number;
  severity: SeverityLevel;
  typeIcon: string;
  isActive?: boolean;
  confidence?: number;
}

interface CrisisMapViewProps {
  crises: MapCrisis[];
  selectedCrisis?: string;
  onPressCrisis?: (crisis: MapCrisis) => void;
  showLegend?: boolean;
  style?: ViewStyle;
  children?: React.ReactNode;
}

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0A0E1A' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B7280' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0A0E1A' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1F2937' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#374151' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#111827' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#111827' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#0F1A12' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#111827' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#374151' }] },
];

export function CrisisMapView({
  crises,
  selectedCrisis,
  onPressCrisis,
  showLegend = true,
  style,
  children,
}: CrisisMapViewProps) {
  const { colors } = useTheme();
  const mapRef = useRef<MapView>(null);

  const handleMarkerPress = useCallback(
    (crisis: MapCrisis) => {
      onPressCrisis?.(crisis);
      // Center map on pressed crisis
      mapRef.current?.animateToRegion(
        {
          latitude: crisis.latitude,
          longitude: crisis.longitude,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        },
        500
      );
    },
    [onPressCrisis]
  );

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={MapDefaults.initialRegion}
        customMapStyle={darkMapStyle}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {crises.map((crisis) => (
          <Marker
            key={crisis.id}
            coordinate={{
              latitude: crisis.latitude,
              longitude: crisis.longitude,
            }}
            onPress={() => handleMarkerPress(crisis)}
          >
            <CrisisMarker
              crisis={crisis}
              isSelected={selectedCrisis === crisis.id}
              onPress={() => handleMarkerPress(crisis)}
            />
            <Callout tooltip>
              <View style={[styles.callout, { backgroundColor: colors.surface }]}>
                <View style={[styles.calloutAccent, { backgroundColor: SeverityColors[crisis.severity] }]} />
                <Text style={[styles.calloutTitle, { color: colors.textPrimary }]}>
                  {crisis.title}
                </Text>
                <Text style={[styles.calloutLocation, { color: colors.textSecondary }]}>
                  📍 {crisis.location}
                </Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {children}
      </MapView>

      {showLegend && <MapLegend style={styles.legend} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  legend: {
    position: 'absolute',
    bottom: Spacing.lg,
    left: Spacing.lg,
  },
  callout: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minWidth: 160,
    maxWidth: 250,
    overflow: 'hidden',
  },
  calloutAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  calloutTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 4,
  },
  calloutLocation: {
    fontSize: FontSizes.sm,
  },
});
