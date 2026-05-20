/**
 * Crisis Map Screen — Interactive map with crisis markers
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
  SeverityColors,
  MapDefaults,
} from '@/constants/theme';

// Import MapView conditionally to avoid errors if not available
let MapView: any;
let Marker: any;
let Polyline: any;
let Callout: any;
try {
  const maps = require('react-native-maps');
  MapView = maps.default;
  Marker = maps.Marker;
  Polyline = maps.Polyline;
  Callout = maps.Callout;
} catch (e) {
  // Will render fallback if maps not available
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ─── Mock Crisis Data with coordinates ─────────────────────────────
const MOCK_MAP_CRISES = [
  {
    id: 'crisis-001',
    type: 'flood',
    title: 'Urban Flooding',
    location: 'G-10 Markaz',
    severity: 'critical' as const,
    latitude: 33.6690,
    longitude: 73.0169,
    description: 'Severe urban flooding. Roads submerged, vehicles stranded.',
  },
  {
    id: 'crisis-002',
    type: 'accident',
    title: 'Multi-Vehicle Collision',
    location: 'IJP Road, Faizabad',
    severity: 'high' as const,
    latitude: 33.6994,
    longitude: 73.0590,
    description: '5 vehicles involved. 3 injuries reported. Road partially blocked.',
  },
  {
    id: 'crisis-003',
    type: 'roadBlock',
    title: 'Road Blockage',
    location: 'Blue Area, Jinnah Ave',
    severity: 'medium' as const,
    latitude: 33.7294,
    longitude: 73.0931,
    description: 'Construction work blocking 2 lanes. Traffic diverted.',
  },
  {
    id: 'crisis-004',
    type: 'infrastructure',
    title: 'Power Line Down',
    location: 'F-8 Markaz',
    severity: 'high' as const,
    latitude: 33.7010,
    longitude: 73.0340,
    description: 'Electricity pole fallen due to storm. Area without power.',
  },
];

// ─── Mock Route Data ────────────────────────────────────────────────
const MOCK_ORIGINAL_ROUTE = [
  { latitude: 33.6690, longitude: 73.0169 },
  { latitude: 33.6750, longitude: 73.0200 },
  { latitude: 33.6830, longitude: 73.0280 },
  { latitude: 33.6900, longitude: 73.0350 },
  { latitude: 33.7010, longitude: 73.0340 },
];

const MOCK_ALTERNATE_ROUTE = [
  { latitude: 33.6690, longitude: 73.0169 },
  { latitude: 33.6600, longitude: 73.0250 },
  { latitude: 33.6550, longitude: 73.0400 },
  { latitude: 33.6650, longitude: 73.0500 },
  { latitude: 33.6800, longitude: 73.0450 },
  { latitude: 33.7010, longitude: 73.0340 },
];

const severityMarkerColors: Record<string, string> = {
  critical: '#EF4444',
  high: '#F97316',
  medium: '#F59E0B',
  low: '#10B981',
};

export default function CrisisMapScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [selectedCrisis, setSelectedCrisis] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);
  const [mapFilter, setMapFilter] = useState<'all' | 'critical' | 'active'>('all');
  const mapRef = useRef<any>(null);

  const filteredCrises = MOCK_MAP_CRISES.filter((c) => {
    if (mapFilter === 'critical') return c.severity === 'critical';
    return true;
  });

  const darkMapStyle = [
    { elementType: 'geometry', stylers: [{ color: '#0A0E1A' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#9CA3AF' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0A0E1A' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1F2937' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#374151' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#111827' }] },
    { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#111827' }] },
  ];

  const renderMap = () => {
    if (!MapView) {
      // Fallback when maps not available
      return (
        <View style={[styles.mapFallback, { backgroundColor: colors.surface }]}>
          <Ionicons name="map" size={64} color={colors.textMuted} />
          <Text style={[styles.fallbackText, { color: colors.textSecondary }]}>
            Map requires development build
          </Text>
          <Text style={[styles.fallbackSubtext, { color: colors.textMuted }]}>
            Run `npx expo run:android` to enable maps
          </Text>
          {/* Show crisis list as fallback */}
          <View style={styles.fallbackList}>
            {MOCK_MAP_CRISES.map((crisis) => (
              <TouchableOpacity
                key={crisis.id}
                style={[styles.fallbackItem, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
                onPress={() => router.push(`/crisis/${crisis.id}` as any)}
              >
                <View style={[styles.fallbackDot, { backgroundColor: severityMarkerColors[crisis.severity] }]} />
                <View style={styles.fallbackItemContent}>
                  <Text style={[styles.fallbackItemTitle, { color: colors.textPrimary }]}>{crisis.title}</Text>
                  <Text style={[styles.fallbackItemLocation, { color: colors.textSecondary }]}>
                    {crisis.location} • {crisis.severity.toUpperCase()}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    }

    return (
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={MapDefaults.initialRegion}
        customMapStyle={isDark ? darkMapStyle : undefined}
        showsUserLocation
        showsCompass
        showsScale
      >
        {filteredCrises.map((crisis) => (
          <Marker
            key={crisis.id}
            coordinate={{ latitude: crisis.latitude, longitude: crisis.longitude }}
            pinColor={severityMarkerColors[crisis.severity]}
            onPress={() => setSelectedCrisis(crisis.id)}
          >
            <Callout onPress={() => router.push(`/crisis/${crisis.id}` as any)}>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{crisis.title}</Text>
                <Text style={styles.calloutLocation}>{crisis.location}</Text>
                <Text style={styles.calloutDesc}>{crisis.description}</Text>
                <Text style={[styles.calloutSeverity, { color: severityMarkerColors[crisis.severity] }]}>
                  {crisis.severity.toUpperCase()} — Tap for details
                </Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {/* Route overlays */}
        {showRoutes && (
          <>
            <Polyline
              coordinates={MOCK_ORIGINAL_ROUTE}
              strokeWidth={4}
              strokeColor="rgba(239,68,68,0.6)"
              lineDashPattern={[10, 5]}
            />
            <Polyline
              coordinates={MOCK_ALTERNATE_ROUTE}
              strokeWidth={4}
              strokeColor="#10B981"
            />
          </>
        )}
      </MapView>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {renderMap()}

      {/* Top Bar Overlay */}
      <SafeAreaView style={styles.topOverlay}>
        <View style={[styles.topBar, { backgroundColor: colors.surfaceGlass }]}>
          <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Crisis Map</Text>
          <View style={styles.topActions}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                mapFilter === 'all' && { backgroundColor: colors.primary },
              ]}
              onPress={() => setMapFilter('all')}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: mapFilter === 'all' ? '#fff' : colors.textSecondary },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                mapFilter === 'critical' && { backgroundColor: '#EF4444' },
              ]}
              onPress={() => setMapFilter('critical')}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: mapFilter === 'critical' ? '#fff' : colors.textSecondary },
                ]}
              >
                Critical
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* Legend */}
      <View style={[styles.legend, { backgroundColor: colors.surfaceGlass, borderColor: colors.border }]}>
        <Text style={[styles.legendTitle, { color: colors.textSecondary }]}>LEGEND</Text>
        {Object.entries(severityMarkerColors).map(([level, color]) => (
          <View key={level} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: color }]} />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </Text>
          </View>
        ))}
        <View style={styles.legendDivider} />
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: 'rgba(239,68,68,0.6)' }]} />
          <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Blocked Route</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#10B981' }]} />
          <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Alternate Route</Text>
        </View>
      </View>

      {/* Route Toggle */}
      <TouchableOpacity
        style={[
          styles.routeToggle,
          {
            backgroundColor: showRoutes ? colors.primary : colors.surfaceGlass,
            borderColor: colors.border,
          },
        ]}
        onPress={() => setShowRoutes(!showRoutes)}
      >
        <Ionicons name="git-branch" size={20} color={showRoutes ? '#fff' : colors.textSecondary} />
        <Text style={[styles.routeToggleText, { color: showRoutes ? '#fff' : colors.textSecondary }]}>
          Routes
        </Text>
      </TouchableOpacity>

      {/* Crisis Count Badge */}
      <View style={[styles.crisisCount, { backgroundColor: colors.dangerGlow, borderColor: '#EF4444' }]}>
        <Ionicons name="alert-circle" size={16} color="#EF4444" />
        <Text style={[styles.crisisCountText, { color: '#EF4444' }]}>
          {filteredCrises.length} active
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  mapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  fallbackText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginTop: Spacing.md,
  },
  fallbackSubtext: {
    fontSize: FontSizes.sm,
    textAlign: 'center',
  },
  fallbackList: {
    width: '100%',
    marginTop: Spacing.xxl,
    gap: Spacing.sm,
  },
  fallbackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  fallbackDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  fallbackItemContent: {
    flex: 1,
  },
  fallbackItemTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  fallbackItemLocation: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  // Top overlay
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  topTitle: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  topActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  filterText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  // Legend
  legend: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 120 : 85,
    left: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  legendTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLine: {
    width: 20,
    height: 3,
    borderRadius: 2,
  },
  legendLabel: {
    fontSize: FontSizes.xs,
  },
  legendDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 2,
  },
  // Route toggle
  routeToggle: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 120 : 85,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: 4,
  },
  routeToggleText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  // Crisis count
  crisisCount: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 80,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: 4,
  },
  crisisCountText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  // Callout
  callout: {
    padding: Spacing.sm,
    maxWidth: 200,
  },
  calloutTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#111827',
  },
  calloutLocation: {
    fontSize: FontSizes.sm,
    color: '#6B7280',
    marginTop: 2,
  },
  calloutDesc: {
    fontSize: FontSizes.sm,
    color: '#374151',
    marginTop: 4,
  },
  calloutSeverity: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    marginTop: 4,
  },
});
