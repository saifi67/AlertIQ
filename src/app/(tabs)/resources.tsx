import { BorderRadius, FontSizes, FontWeights, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useCrisisStore } from "@/store/crisisStore";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

interface Resource {
  id: string;
  name: string;
  type: "ambulance" | "fire_truck" | "rescue_unit" | "pump";
  status: "available" | "dispatched" | "maintenance";
  location: string;
  crisisId?: string;
}

const INITIAL_RESOURCES: Resource[] = [
  { id: "amb-01", name: "Ambulance Unit 1", type: "ambulance", status: "available", location: "PIMS Hospital" },
  { id: "amb-02", name: "Ambulance Unit 2", type: "ambulance", status: "dispatched", location: "G-10 Markaz", crisisId: "crisis-001" },
  { id: "amb-03", name: "Ambulance Unit 3", type: "ambulance", status: "available", location: "Polyclinic" },
  { id: "fire-01", name: "Fire Tender Alpha", type: "fire_truck", status: "available", location: "CDA Fire HQ" },
  { id: "fire-02", name: "Fire Tender Bravo", type: "fire_truck", status: "maintenance", location: "Sector I-9" },
  { id: "res-01", name: "Rescue 1122 Team A", type: "rescue_unit", status: "dispatched", location: "IJP Road", crisisId: "crisis-002" },
  { id: "pump-01", name: "Heavy Water Pump", type: "pump", status: "dispatched", location: "G-10 Markaz", crisisId: "crisis-001" },
];

const RESOURCE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  ambulance: "medkit",
  fire_truck: "flame",
  rescue_unit: "shield",
  pump: "water",
};

export default function ResourcesScreen() {
  const { colors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const [resources, setResources] = useState<Resource[]>(INITIAL_RESOURCES);
  const [filter, setFilter] = useState<"all" | "available" | "dispatched">("all");

  const filteredResources = resources.filter(
    (r) => filter === "all" || r.status === filter
  );

  const availableCount = resources.filter((r) => r.status === "available").length;
  const dispatchedCount = resources.filter((r) => r.status === "dispatched").length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Command Center</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Resource Allocation & Logistics</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{availableCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Available</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{dispatchedCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Dispatched</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{resources.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Units</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === "all" ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated }]}
          onPress={() => setFilter("all")}
        >
          <Text style={[styles.filterText, filter === "all" ? { color: "#FFF" } : { color: colors.textSecondary }]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === "available" ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated }]}
          onPress={() => setFilter("available")}
        >
          <Text style={[styles.filterText, filter === "available" ? { color: "#FFF" } : { color: colors.textSecondary }]}>Available</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === "dispatched" ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated }]}
          onPress={() => setFilter("dispatched")}
        >
          <Text style={[styles.filterText, filter === "dispatched" ? { color: "#FFF" } : { color: colors.textSecondary }]}>Dispatched</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.xl }]}>
        {filteredResources.map((res) => (
          <View key={res.id} style={[styles.resourceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name={RESOURCE_ICONS[res.type]} size={24} color={colors.primary} />
            </View>
            
            <View style={styles.cardInfo}>
              <Text style={[styles.resourceName, { color: colors.textPrimary }]}>{res.name}</Text>
              <Text style={[styles.resourceLocation, { color: colors.textSecondary }]}>📍 {res.location}</Text>
            </View>
            
            <View style={[
              styles.statusBadge, 
              res.status === "available" ? { backgroundColor: colors.primary + "20" } : 
              res.status === "dispatched" ? { backgroundColor: "#F59E0B20" } : 
              { backgroundColor: colors.textMuted + "20" }
            ]}>
              <Text style={[
                styles.statusText,
                res.status === "available" ? { color: colors.primary } : 
                res.status === "dispatched" ? { color: "#F59E0B" } : 
                { color: colors.textSecondary }
              ]}>
                {res.status.toUpperCase()}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  headerSubtitle: {
    fontSize: FontSizes.md,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    marginTop: 4,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
  },
  filterText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  resourceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  resourceLocation: {
    fontSize: FontSizes.xs,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
  },
});
