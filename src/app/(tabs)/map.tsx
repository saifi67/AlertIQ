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
import { useAuthStore } from "@/store/authStore";
import { useCrisisStore } from "@/store/crisisStore";
import { useReportStore } from "@/store/reportStore";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// Import MapView conditionally to avoid errors if not available
let MapView: any;
let Marker: any;
let Polyline: any;
let Callout: any;
let Circle: any;
try {
  if (Platform.OS !== "web") {
    const maps = require("react-native-maps");
    MapView = maps.default;
    Marker = maps.Marker;
    Polyline = maps.Polyline;
    Callout = maps.Callout;
    Circle = maps.Circle;
  }
} catch (e) {
  // Will render fallback if maps not available
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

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
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const [selectedCrisisId, setSelectedCrisisId] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);
  const [mapFilter, setMapFilter] = useState<"all" | "critical" | "active">(
    "all",
  );
  const [pulse, setPulse] = useState(true);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const mapRef = useRef<any>(null);
  const { profile, defaultLocation } = useAuthStore();

  useEffect(() => {
    (async () => {
      // Operator gets Nationwide (Islamabad default for demo zoom out), Citizens get local
      if (profile?.role === "operator") return;

      if (defaultLocation) {
        setUserLocation({
          latitude: defaultLocation.latitude,
          longitude: defaultLocation.longitude,
        });
        mapRef.current?.animateToRegion(
          {
            latitude: defaultLocation.latitude,
            longitude: defaultLocation.longitude,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          },
          1000,
        );
        return;
      }

      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      let location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      mapRef.current?.animateToRegion(
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        },
        1000,
      );
    })();
  }, [profile?.role, defaultLocation]);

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

  const isOperator = profile?.role === "operator";
  const reports = useReportStore((state) => state.reports);
  const authenticateReport = useReportStore((s) => s.authenticateReport);
  const unverifiedReports = reports.filter(
    (r) =>
      (r.status === "unverified" || r.status === "verifying" || r.status === "partial") && r.coordinates,
  );

  const selectedCrisis =
    activeCrises.find((c) => c.id === selectedCrisisId) || null;

  const selectedReport =
    reports.find((r) => r.id === selectedReportId) || null;

  // Handle marker tap
  const handleSelectCrisis = (id: string) => {
    setSelectedCrisisId(id);
    setSelectedReportId(null);
  };

  const handleSelectReport = (id: string) => {
    setSelectedReportId(id);
    setSelectedCrisisId(null);
  };

  const renderNativeMap = () => {
    return (
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={
          profile?.role === "operator"
            ? {
                latitude: 30.3753, // Center of Pakistan
                longitude: 69.3451,
                latitudeDelta: 12.0,
                longitudeDelta: 12.0,
              }
            : {
                latitude:
                  userLocation?.latitude || MapDefaults.initialRegion.latitude,
                longitude:
                  userLocation?.longitude ||
                  MapDefaults.initialRegion.longitude,
                latitudeDelta: 0.1,
                longitudeDelta: 0.1,
              }
        }
        showsUserLocation
        showsCompass
        showsScale
      >
        {filteredCrises.map((crisis) => {
          const color = severityColors[crisis.severity] || colors.danger;
          const isSelected = selectedCrisisId === crisis.id;

          return (
            <React.Fragment key={crisis.id}>
              {Circle && crisis.affectedArea?.radiusKm && (
                <Circle
                  center={{
                    latitude: crisis.location.latitude,
                    longitude: crisis.location.longitude,
                  }}
                  radius={crisis.affectedArea.radiusKm * 1000}
                  fillColor={`${color}20`}
                  strokeColor={`${color}80`}
                  strokeWidth={1}
                />
              )}
              <Marker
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
            </React.Fragment>
          );
        })}

        {/* Report Pins — color and icon by status and severity */}
        {reports.filter((r) => r.coordinates).map((report) => {
          const isSelected = selectedReportId === report.id;
          const isAuthenticated = report.operatorAuthenticated;
          const isCorroborated = report.status === "corroborated" || isAuthenticated;
          const isPartial = report.status === "partial";
          const isVerifying = report.status === "verifying";

          // Severity-based icon (shown when corroborated/authenticated)
          const severityIconMap: Record<string, string> = {
            critical: "flame",
            high: "warning",
            medium: "alert-circle",
            low: "information-circle",
          };

          // Pin color logic
          const pinColor = isCorroborated
            ? (severityColors[report.severity] || "#10B981")
            : isPartial
              ? "#F59E0B"
              : isVerifying
                ? "#3B82F6"
                : "#6B7280";

          // Icon logic — severity-based after authentication, generic otherwise
          const pinIcon = isCorroborated
            ? (severityIconMap[report.severity] || "shield-checkmark")
            : isPartial
              ? "alert-circle"
              : isVerifying
                ? "time"
                : "help";

          const pinSize = isCorroborated ? 32 : 24;

          return (
            <Marker
              key={report.id}
              coordinate={{
                latitude: report.coordinates!.latitude,
                longitude: report.coordinates!.longitude,
              }}
              onPress={() => handleSelectReport(report.id)}
            >
              <View
                style={[
                  styles.markerCore,
                  {
                    backgroundColor: pinColor,
                    borderColor: isSelected ? "#FFF" : report.isMocked ? "#A78BFA" : "rgba(255,255,255,0.4)",
                    borderWidth: isSelected ? 3 : report.isMocked ? 2 : 1.5,
                    borderStyle: report.isMocked ? "dashed" : "solid",
                    opacity: isCorroborated ? 1 : isPartial ? 0.9 : 0.7,
                    width: pinSize,
                    height: pinSize,
                    borderRadius: pinSize / 2,
                  },
                ]}
              >
                <Ionicons name={pinIcon as any} size={isCorroborated ? 16 : 12} color="#FFF" />
              </View>
            </Marker>
          );
        })}
      </MapView>


    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Conditionally render Native Map or premium Fallback Vector Map */}
      {MapView ? (
        renderNativeMap()
      ) : (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ color: colors.textSecondary }}>
            Maps are not supported on this device.
          </Text>
        </View>
      )}

      {/* Top Bar Overlay */}
      <SafeAreaView
        style={styles.topOverlay}
        edges={["top", "left", "right"]}
        pointerEvents="box-none"
      >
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

        {/* Active Count Badge */}
        <View
          style={[
            styles.crisisCount,
            { backgroundColor: colors.dangerGlow, borderColor: "#EF4444" },
          ]}
        >
          <Ionicons name={"location" as any} size={16} color="#EF4444" />
          <Text style={[styles.crisisCountText, { color: "#EF4444" }]}>
            {filteredCrises.length} Hotspots
          </Text>
        </View>
      </SafeAreaView>

      {/* Dynamic Bottom Container for Legend and Card */}
      <View
        style={[styles.bottomOverlay, { bottom: tabBarHeight }]}
        pointerEvents="box-none"
      >
        {/* Selected Crisis Floating Details Card (Rendered first so it appears above legend in column) */}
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
                    {
                      backgroundColor: severityColors[selectedCrisis.severity],
                    },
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

            <Text
              style={[styles.cardLocation, { color: colors.textSecondary }]}
            >
              📍 {selectedCrisis.location.name} •{" "}
              {selectedCrisis.affectedArea.sectors.join(", ")}
            </Text>

            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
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
                onPress={() =>
                router.push(`/crisis/${selectedCrisis.id}` as any)
                }
              >
                <Text style={styles.actionBtnText}>Analyze Details</Text>
                <Ionicons name="chevron-forward" size={14} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {selectedReport && (
          <View
            style={[
              styles.detailsCard,
              {
                backgroundColor: colors.surfaceGlass,
                borderColor: selectedReport.operatorAuthenticated ? "#10B98160" : colors.border,
              },
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleContainer}>
                <View
                  style={[
                    styles.severityIndicator,
                    { backgroundColor: severityColors[selectedReport.severity] || "#6B7280" },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                    {selectedReport.category.charAt(0).toUpperCase() + selectedReport.category.slice(1)}
                  </Text>
                  {selectedReport.authorName && (
                    <Text style={[styles.cardLocation, { color: colors.textMuted, marginTop: 0, fontSize: FontSizes.xs }]}>
                      by {selectedReport.authorName}
                    </Text>
                  )}
                </View>
              </View>
              <TouchableOpacity onPress={() => setSelectedReportId(null)}>
                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <View style={[{
                paddingHorizontal: 8, paddingVertical: 3,
                borderRadius: BorderRadius.round,
                backgroundColor: selectedReport.operatorAuthenticated ? "#10B98120" :
                  selectedReport.status === "verifying" ? "#F59E0B20" : "#6B728020",
              }]}>
                <Text style={[{ fontSize: FontSizes.xs, fontWeight: FontWeights.bold,
                  color: selectedReport.operatorAuthenticated ? "#10B981" :
                    selectedReport.status === "verifying" ? "#F59E0B" : "#6B7280"
                }]}>
                  {selectedReport.operatorAuthenticated ? "✓ VERIFIED" :
                    selectedReport.status === "verifying" ? "PROCESSING" :
                    selectedReport.status === "partial" ? "PARTIAL" : "UNVERIFIED"}
                </Text>
              </View>
              {selectedReport.isMocked && (
                <View style={[{ paddingHorizontal: 8, paddingVertical: 3,
                  borderRadius: BorderRadius.round, backgroundColor: colors.primaryGlow }]}>
                  <Text style={[{ fontSize: FontSizes.xs, fontWeight: FontWeights.bold, color: colors.primary }]}>
                    SIM
                  </Text>
                </View>
              )}
              {selectedReport.severity && (
                <View style={[{ paddingHorizontal: 8, paddingVertical: 3,
                  borderRadius: BorderRadius.round,
                  backgroundColor: (severityColors[selectedReport.severity] || "#6B7280") + "20" }]}>
                  <Text style={[{ fontSize: FontSizes.xs, fontWeight: FontWeights.bold,
                    color: severityColors[selectedReport.severity] || "#6B7280" }]}>
                    {selectedReport.severity.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.cardLocation, { color: colors.textSecondary }]}>
              📍 {selectedReport.location}
            </Text>

            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              {selectedReport.description}
            </Text>

            {selectedReport.imageUri && (
              <Image
                source={{ uri: selectedReport.imageUri }}
                style={{
                  width: "100%",
                  height: 120,
                  borderRadius: BorderRadius.md,
                  marginTop: Spacing.sm,
                }}
                resizeMode="cover"
              />
            )}

            {/* Operator Auth Button */}
            {isOperator && !selectedReport.operatorAuthenticated && (
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { backgroundColor: "#10B981", marginTop: Spacing.sm },
                ]}
                onPress={() => {
                  authenticateReport(
                    selectedReport.id,
                    profile?.id || "operator",
                    "Manually verified by operator",
                  );
                  setSelectedReportId(null);
                }}
              >
                <Ionicons name="shield-checkmark" size={14} color="#fff" />
                <Text style={styles.actionBtnText}>Authenticate Report</Text>
              </TouchableOpacity>
            )}
            {isOperator && selectedReport.operatorAuthenticated && (
              <View style={[styles.actionBtn, { backgroundColor: "#10B98120", marginTop: Spacing.sm }]}>
                <Ionicons name="shield-checkmark" size={14} color="#10B981" />
                <Text style={[styles.actionBtnText, { color: "#10B981" }]}>Authenticated by Operator</Text>
              </View>
            )}

            {/* Citizen Voting */}
            {!isOperator && (
              <View style={{
                flexDirection: "row",
                justifyContent: "space-between",
                borderTopWidth: 1,
                borderTopColor: colors.border,
                paddingTop: Spacing.sm,
                marginTop: Spacing.sm,
              }}>
                <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Ionicons name="thumbs-up-outline" size={16} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: FontSizes.xs }}>
                    Real ({selectedReport.votes?.upvotes || 0})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Ionicons name="thumbs-down-outline" size={16} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: FontSizes.xs }}>
                    Fake ({selectedReport.votes?.downvotes || 0})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Ionicons name="help-circle-outline" size={16} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: FontSizes.xs }}>
                    Unsure ({selectedReport.votes?.unsure || 0})
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Legend Map Key */}
        <View
          style={[
            styles.legend,
            {
              backgroundColor: colors.surfaceGlass,
              borderColor: colors.border,
            },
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
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateX: -40 }, { translateY: -25 }],
    width: 80, // Giving explicit width to center text above dot
    gap: 4,
  },
  sectorLabelBackground: {
    backgroundColor: "rgba(10, 14, 28, 0.7)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  sectorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 3,
  },
  sectorNodeText: {
    fontSize: 10,
    fontFamily: "System",
    fontWeight: "bold",
    letterSpacing: 0.5,
    textAlign: "center",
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
  bottomOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  detailsCard: {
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
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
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
    alignSelf: "flex-end",
    marginRight: Spacing.lg,
    marginTop: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: 4,
  },
  crisisCountText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
});
