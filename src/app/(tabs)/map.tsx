/**
 * Crisis Map Screen — Interactive map with crisis markers
 */

import {
    BorderRadius,
    FontSizes,
    FontWeights,
    MapDefaults,
    Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useCrisisStore } from "@/store/crisisStore";
import { useReportStore } from "@/store/reportStore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Dimensions,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import MapView conditionally to avoid errors if not available
let MapView: any;
let Marker: any;
let Polyline: any;
let Callout: any;
try {
  if (Platform.OS !== "web") {
    const maps = require("react-native-maps");
    MapView = maps.default;
    Marker = maps.Marker;
    Polyline = maps.Polyline;
    Callout = maps.Callout;
  }
} catch (e) {
  // Will render fallback if maps not available
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// ─── Coordinate Normalizer for Vector Map ───────────────────────────
const MIN_LAT = 33.58;
const MAX_LAT = 33.74;
const MIN_LON = 72.99;
const MAX_LON = 73.13;

function getXY(latitude: number, longitude: number) {
  // Translate GPS coordinates to percentages on our custom radar vector canvas
  const y = 100 - ((latitude - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 100;
  const x = ((longitude - MIN_LON) / (MAX_LON - MIN_LON)) * 100;

  return {
    x: `${Math.min(92, Math.max(8, x))}%`,
    y: `${Math.min(92, Math.max(8, y))}%`,
  };
}

// ─── Default Mock Crises (if store is empty) ───────────────────────────
const DEFAULT_CRISES = [
  {
    id: "crisis-001",
    type: "flood",
    title: "Urban Flooding",
    location: { name: "G-10 Markaz", latitude: 33.669, longitude: 73.0169 },
    severity: "critical" as const,
    description: "Severe urban flooding. Roads submerged, vehicles stranded.",
    affectedArea: {
      sectors: ["G-10"],
      radiusKm: 1.5,
      estimatedPopulation: 15000,
    },
  },
  {
    id: "crisis-002",
    type: "accident",
    title: "Multi-Vehicle Collision",
    location: { name: "IJP Road", latitude: 33.61, longitude: 73.05 },
    severity: "high" as const,
    description: "5 vehicles involved. 3 injuries reported. Road blocked.",
    affectedArea: {
      sectors: ["Rawalpindi"],
      radiusKm: 0.8,
      estimatedPopulation: 8000,
    },
  },
  {
    id: "crisis-003",
    type: "roadBlock",
    title: "Road Blockage",
    location: { name: "Blue Area", latitude: 33.7294, longitude: 73.0931 },
    severity: "medium" as const,
    description: "Construction work blocking 2 lanes. Traffic diverted.",
    affectedArea: {
      sectors: ["Blue Area"],
      radiusKm: 0.5,
      estimatedPopulation: 12000,
    },
  },
];

// Major sectors for spatial orientation on vector map
const VECTOR_SECTOR_NODES = [
  { name: "Faisal Mosque", lat: 33.7296, lon: 73.0372 },
  { name: "F-8 Markaz", lat: 33.7055, lon: 73.0285 },
  { name: "G-10 Markaz", lat: 33.6695, lon: 73.0162 },
  { name: "Blue Area", lat: 33.7294, lon: 73.0931 },
  { name: "I-8 Sector", lat: 33.6634, lon: 73.0785 },
  { name: "Faizabad", lat: 33.665, lon: 73.081 },
  { name: "Saddar", lat: 33.5961, lon: 73.0478 },
];

const severityColors: Record<string, string> = {
  critical: "#EF4444",
  high: "#F97316",
  medium: "#F59E0B",
  low: "#10B981",
  info: "#3B82F6",
};

export default function CrisisMapScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [selectedCrisisId, setSelectedCrisisId] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);
  const [mapFilter, setMapFilter] = useState<"all" | "critical" | "active">(
    "all",
  );
  const [pulse, setPulse] = useState(true);
  const [useVectorMap, setUseVectorMap] = useState(false);
  const mapRef = useRef<any>(null);

  // Pulsating animation trigger
  useEffect(() => {
    const interval = setInterval(() => {
      setPulse((p) => !p);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  // Bind to Zustand store crises
  const storeCrises = useCrisisStore((state) => state.activeCrises);
  const activeCrises = storeCrises.length > 0 ? storeCrises : DEFAULT_CRISES;

  // Filter crises
  const filteredCrises = activeCrises.filter((c) => {
    if (mapFilter === "critical")
      return c.severity === "critical" || c.severity === "extreme";
    return true;
  });

  const reports = useReportStore((state) => state.reports);
  const unverifiedReports = reports.filter(
    (r) =>
      (r.status === "unverified" || r.status === "partial") && r.coordinates,
  );

  const selectedCrisis =
    activeCrises.find((c) => c.id === selectedCrisisId) || null;

  // Handle marker tap
  const handleSelectCrisis = (id: string) => {
    setSelectedCrisisId(id);
  };

  // ─── Render Vector Fallback Map (for Web or when native map fails) ─────
  const renderVectorMap = () => {
    return (
      <View style={[styles.vectorCanvas, { backgroundColor: "#0A0E1C" }]}>
        {/* Subtle grid lines */}
        <View style={styles.gridOverlay}>
          {Array.from({ length: 8 }).map((_, i) => (
            <View
              key={`h-${i}`}
              style={[
                styles.gridLineH,
                { top: `${(i + 1) * 12.5}%`, backgroundColor: colors.border },
              ]}
            />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <View
              key={`v-${i}`}
              style={[
                styles.gridLineV,
                { left: `${(i + 1) * 12.5}%`, backgroundColor: colors.border },
              ]}
            />
          ))}
        </View>

        {/* Major connecting roads / routes visualizer */}
        <View style={styles.roadNetworkLayer}>
          {/* Margalla Road / Jinnah Avenue representation */}
          <View
            style={[
              styles.roadLine,
              {
                top: "25%",
                left: "10%",
                width: "80%",
                transform: [{ rotate: "-5deg" }],
              },
            ]}
          />
          {/* IJP Road / Srinagar Highway representation */}
          <View
            style={[
              styles.roadLine,
              {
                top: "55%",
                left: "10%",
                width: "85%",
                transform: [{ rotate: "10deg" }],
              },
            ]}
          />
          {/* Murree Road / Faizabad Interchange representation */}
          <View
            style={[
              styles.roadLine,
              {
                top: "30%",
                left: "70%",
                height: "55%",
                width: 2,
                transform: [{ rotate: "15deg" }],
              },
            ]}
          />
        </View>

        {/* Named landmark labels for orientation */}
        {VECTOR_SECTOR_NODES.map((node) => {
          const { x, y } = getXY(node.lat, node.lon);
          return (
            <View
              key={node.name}
              style={[
                styles.sectorLabelNode,
                { left: x as any, top: y as any },
              ]}
            >
              <View
                style={[
                  styles.sectorDot,
                  { backgroundColor: colors.textMuted },
                ]}
              />
              <Text
                style={[styles.sectorNodeText, { color: colors.textSecondary }]}
              >
                {node.name}
              </Text>
            </View>
          );
        })}

        {/* Active Crises Markers */}
        {filteredCrises.map((crisis) => {
          const { x, y } = getXY(
            crisis.location.latitude,
            crisis.location.longitude,
          );
          const color = severityColors[crisis.severity] || colors.danger;
          const isSelected = selectedCrisisId === crisis.id;

          return (
            <TouchableOpacity
              key={crisis.id}
              style={[
                styles.crisisMarkerContainer,
                { left: x as any, top: y as any },
              ]}
              onPress={() => handleSelectCrisis(crisis.id)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.markerHalo,
                  {
                    backgroundColor: `${color}26`,
                    opacity: pulse ? 0.85 : 0.45,
                    transform: [{ scale: pulse ? 1.15 : 0.95 }],
                  },
                ]}
              />
              {/* Outer pulsing ring */}
              <View
                style={[
                  styles.pulseRing,
                  {
                    borderColor: color,
                    transform: [{ scale: pulse ? 1.85 : 1.15 }],
                    opacity: pulse ? 0.22 : 0.55,
                  },
                ]}
              />
              {/* Core marker */}
              <View
                style={[
                  styles.markerCore,
                  {
                    backgroundColor: color,
                    borderColor: isSelected
                      ? "#FFFFFF"
                      : "rgba(255,255,255,0.4)",
                    borderWidth: isSelected ? 3 : 2,
                  },
                ]}
              >
                <Ionicons
                  name={
                    crisis.type === "flood"
                      ? "water"
                      : crisis.type === "heatwave"
                        ? "sunny"
                        : "alert"
                  }
                  size={16}
                  color="#FFF"
                />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const renderNativeMap = () => {
    return (
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={MapDefaults.initialRegion}
        showsUserLocation
        showsCompass
        showsScale
      >
        {filteredCrises.map((crisis) => {
          const color = severityColors[crisis.severity] || colors.danger;
          const isSelected = selectedCrisisId === crisis.id;

          return (
            <Marker
              key={crisis.id}
              coordinate={{
                latitude: crisis.location.latitude,
                longitude: crisis.location.longitude,
              }}
              onPress={() => handleSelectCrisis(crisis.id)}
            >
              <View
                style={[
                  styles.markerHalo,
                  {
                    backgroundColor: `${color}26`,
                    opacity: pulse ? 0.85 : 0.45,
                    transform: [{ scale: pulse ? 1.15 : 0.95 }],
                  },
                ]}
              />
              <View
                style={[
                  styles.pulseRing,
                  {
                    borderColor: color,
                    transform: [{ scale: pulse ? 1.85 : 1.15 }],
                    opacity: pulse ? 0.22 : 0.55,
                  },
                ]}
              />
              <View
                style={[
                  styles.markerCore,
                  {
                    backgroundColor: color,
                    borderColor: isSelected
                      ? "#FFFFFF"
                      : "rgba(255,255,255,0.4)",
                    borderWidth: isSelected ? 3 : 2,
                  },
                ]}
              >
                <Ionicons
                  name={
                    crisis.type === "flood"
                      ? "water"
                      : crisis.type === "heatwave"
                        ? "sunny"
                        : "alert"
                  }
                  size={16}
                  color="#FFF"
                />
              </View>
            </Marker>
          );
        })}

        {/* Ghost Pins for Unverified Reports */}
        {unverifiedReports.map((report) => (
          <Marker
            key={report.id}
            coordinate={{
              latitude: report.coordinates!.latitude,
              longitude: report.coordinates!.longitude,
            }}
          >
            <View
              style={[
                styles.markerCore,
                {
                  backgroundColor: "#6B7280", // Ghost gray
                  borderColor: "rgba(255,255,255,0.4)",
                  borderWidth: 1,
                  opacity: 0.6, // Dimmed
                },
              ]}
            >
              <Ionicons name="help" size={12} color="#FFF" />
            </View>
          </Marker>
        ))}
      </MapView>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Conditionally render Native Map or premium Fallback Vector Map */}
      {!MapView || Platform.OS === "web" || useVectorMap
        ? renderVectorMap()
        : renderNativeMap()}

      {/* Top Bar Overlay */}
      <SafeAreaView style={styles.topOverlay} edges={["top", "left", "right"]}>
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: colors.surfaceGlass,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
            CIRO Crisis Map
          </Text>
          <View style={styles.topActions}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: "rgba(255,255,255,0.1)",
                  marginRight: Spacing.sm,
                },
              ]}
              onPress={() => setUseVectorMap(!useVectorMap)}
            >
              <Text
                style={[styles.filterText, { color: colors.textSecondary }]}
              >
                {useVectorMap ? "Radar" : "Map"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                mapFilter === "all" && { backgroundColor: colors.primary },
              ]}
              onPress={() => setMapFilter("all")}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: mapFilter === "all" ? "#fff" : colors.textSecondary,
                  },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                mapFilter === "critical" && { backgroundColor: "#EF4444" },
              ]}
              onPress={() => setMapFilter("critical")}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color:
                      mapFilter === "critical" ? "#fff" : colors.textSecondary,
                  },
                ]}
              >
                Critical
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* Selected Crisis Floating Details Card */}
      {selectedCrisis && (
        <View
          style={[
            styles.detailsCard,
            {
              backgroundColor: colors.surfaceGlass,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleContainer}>
              <View
                style={[
                  styles.severityIndicator,
                  { backgroundColor: severityColors[selectedCrisis.severity] },
                ]}
              />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                {selectedCrisis.title}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setSelectedCrisisId(null)}>
              <Ionicons
                name="close-circle"
                size={24}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          <Text style={[styles.cardLocation, { color: colors.textSecondary }]}>
            📍 {selectedCrisis.location.name} •{" "}
            {selectedCrisis.affectedArea.sectors.join(", ")}
          </Text>

          <Text
            style={[styles.cardDesc, { color: colors.textSecondary }]}
            numberOfLines={3}
          >
            {selectedCrisis.description}
          </Text>

          <View style={styles.cardActionRow}>
            <Text style={[styles.cardStats, { color: colors.textMuted }]}>
              Impact:{" "}
              {selectedCrisis.affectedArea.estimatedPopulation.toLocaleString()}{" "}
              citizens
            </Text>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push(`/crisis/${selectedCrisis.id}` as any)}
            >
              <Text style={styles.actionBtnText}>Analyze Details</Text>
              <Ionicons name="chevron-forward" size={14} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Legend Map Key */}
      <View
        style={[
          styles.legend,
          { backgroundColor: colors.surfaceGlass, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.legendTitle, { color: colors.textSecondary }]}>
          SEVERITY LEVEL
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.legendScroll}
        >
          {Object.entries(severityColors).map(([level, color]) => (
            <View key={level} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: color }]} />
              <Text
                style={[styles.legendLabel, { color: colors.textSecondary }]}
              >
                {level.toUpperCase()}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Active Count Badge */}
      <View
        style={[
          styles.crisisCount,
          { backgroundColor: colors.dangerGlow, borderColor: "#EF4444" },
        ]}
      >
        <Ionicons name={"radar" as any} size={16} color="#EF4444" />
        <Text style={[styles.crisisCountText, { color: "#EF4444" }]}>
          {filteredCrises.length} Hotspots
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
  // Vector radar fallback styles
  vectorCanvas: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: "relative",
    overflow: "hidden",
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.05,
  },
  gridLineH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
  },
  gridLineV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
  },
  roadNetworkLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  roadLine: {
    position: "absolute",
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
  },
  sectorLabelNode: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    transform: [{ translateX: -15 }, { translateY: -15 }],
    gap: 4,
  },
  sectorDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  sectorNodeText: {
    fontSize: 9,
    fontFamily: "System",
    fontWeight: "bold",
    letterSpacing: 0.5,
    opacity: 0.6,
  },
  crisisMarkerContainer: {
    position: "absolute",
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateX: -26 }, { translateY: -26 }],
  },
  markerHalo: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  pulseRing: {
    position: "absolute",
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
  },
  markerCore: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 4,
  },
  // Top overlay
  topOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  topTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  topActions: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  filterText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  // Floating detail card
  detailsCard: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 180 : 150,
    left: Spacing.lg,
    right: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  severityIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  cardTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    flex: 1,
  },
  cardLocation: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
    fontWeight: FontWeights.semibold,
  },
  cardDesc: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.sm,
    lineHeight: 20,
  },
  cardActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.lg,
    gap: Spacing.md,
  },
  cardStats: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: 4,
  },
  actionBtnText: {
    color: "#FFF",
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  // Legend
  legend: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 110 : 85,
    left: Spacing.lg,
    right: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
    zIndex: 5,
  },
  legendTitle: {
    fontSize: 9,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: 4,
  },
  legendScroll: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 9,
    fontWeight: "bold",
  },
  // Hotspot Count
  crisisCount: {
    position: "absolute",
    top: Platform.OS === "ios" ? 120 : 90,
    right: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: 4,
    zIndex: 10,
  },
  crisisCountText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
});
