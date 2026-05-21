/**
 * Report Screen — Professional Crisis Report Submission
 * Citizen-facing UI: "Report an Incident" with AI analysis running in background
 * Operator-facing UI: Includes AI analysis labels and pipeline view
 */

import {
  BorderRadius,
  FontSizes,
  FontWeights,
  SeverityColors,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { orchestrator } from "@/services/agents/AgentOrchestrator";
import { ParsedReport, reportAgent } from "@/services/agents/ReportAgent";
import { fetchGeocoding } from "@/services/api/googleMapsApi";
import { useAgentStore } from "@/store/agentStore";
import { useAuthStore } from "@/store/authStore";
import { ReportTicket, useReportStore } from "@/store/reportStore";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Conditional MapView import
let MapView: any;
let Marker: any;
try {
  if (Platform.OS !== "web") {
    const maps = require("react-native-maps");
    MapView = maps.default;
    Marker = maps.Marker;
  }
} catch (e) {}

let ImagePicker: typeof import("expo-image-picker") | null = null;
try {
  ImagePicker = require("expo-image-picker");
} catch {
  ImagePicker = null;
}

const CRISIS_CATEGORIES = [
  { key: "flood", label: "Flooding", icon: "water", color: "#3B82F6" },
  { key: "fire", label: "Fire", icon: "flame", color: "#EF4444" },
  { key: "accident", label: "Accident", icon: "car-sport", color: "#F59E0B" },
  { key: "roadBlock", label: "Road Block", icon: "ban", color: "#8B5CF6" },
  { key: "crime", label: "Crime", icon: "shield-outline", color: "#EC4899" },
  { key: "other", label: "Other", icon: "alert-circle", color: "#6B7280" },
] as const;

const SEVERITY_LEVELS = [
  { key: "low", label: "Minor", color: "#10B981", desc: "No immediate danger" },
  { key: "medium", label: "Moderate", color: "#F59E0B", desc: "Some disruption" },
  { key: "high", label: "Serious", color: "#F97316", desc: "Significant impact" },
  { key: "critical", label: "Critical", color: "#EF4444", desc: "Life-threatening" },
] as const;

const VERIFICATION_STEPS = [
  "submitted", "classifying", "geocoding", "weather",
  "traffic", "signal", "deciding", "corroborated", "partial", "unverified",
] as const;

const STEP_ICONS: Record<string, string> = {
  submitted: "checkmark-circle",
  classifying: "prism",
  geocoding: "map",
  weather: "rainy",
  traffic: "car",
  signal: "radio",
  deciding: "hardware-chip",
  corroborated: "shield-checkmark",
  partial: "alert-circle",
  unverified: "close-circle",
};

export default function ReportScreen() {
  const { colors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const profile = useAuthStore((s) => s.profile);
  const isOperator = profile?.role === "operator";

  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const [parsedReport, setParsedReport] = useState<ParsedReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isMapPicking, setIsMapPicking] = useState(false);
  const [pickedCoordinates, setPickedCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [currentCoordinates, setCurrentCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationPending, setLocationPending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);

  const activeTicket = useReportStore((state) =>
    state.reports.find((r) => r.id === activeTicketId),
  );
  const traces = useAgentStore((state) => state.traces);
  const activeTrace = activeTicket?.pipelineId
    ? (traces.find((t) => t.pipelineId === activeTicket.pipelineId) ?? null)
    : null;

  const resolveSubmittedCoordinates = async () => {
    if (pickedCoordinates) return pickedCoordinates;
    if (currentCoordinates) return currentCoordinates;

    const locationHint = parsedReport?.location?.trim() || "";
    if (!locationHint) return null;

    const geocoded = await fetchGeocoding(`${locationHint}, Pakistan`);
    return geocoded
      ? { latitude: geocoded.latitude, longitude: geocoded.longitude }
      : null;
  };

  const handleAnalyzeAndSubmit = async () => {
    if (description.trim().length < 10) return;
    setIsAnalyzing(true);

    const parsed = await reportAgent.analyzeRawText(
      description,
      imageBase64 || undefined,
    );

    if (pickedCoordinates) {
      try {
        const reverse = await Location.reverseGeocodeAsync(pickedCoordinates);
        if (reverse[0]) {
          const resolved = [reverse[0].name, reverse[0].street, reverse[0].city]
            .filter(Boolean)
            .join(", ");
          parsed.location = resolved || parsed.location;
        }
      } catch (e) {}
    }

    // Override with user-selected category/severity if set
    if (selectedCategory) parsed.category = selectedCategory;
    if (selectedSeverity) parsed.severity = selectedSeverity as any;

    setParsedReport(parsed);
    setIsAnalyzing(false);
  };

  const pickImage = async () => {
    if (!ImagePicker) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 || null);
    }
  };

  const handleSubmit = async () => {
    if (!parsedReport) return;
    setIsSubmitting(true);
    const resolvedCoordinates = await resolveSubmittedCoordinates();
    const ticketId = `RPT-${Date.now()}`;
    const newTicket: ReportTicket = {
      id: ticketId,
      description,
      category: parsedReport.category,
      severity: parsedReport.severity,
      location: parsedReport.location,
      coordinates: resolvedCoordinates,
      imageUri: imageUri || undefined,
      status: "verifying",
      verificationStage: "submitted",
      evidence: [],
      timestamp: Date.now(),
      // Author info from Firebase user
      authorId: profile?.uid || profile?.id || "anonymous",
      authorName: profile?.displayName || (isOperator ? "Operator" : "Citizen"),
      authorEmail: profile?.email || undefined,
      votes: { upvotes: 0, downvotes: 0, unsure: 0, userVotes: {} },
    };
    useReportStore.getState().addReport(newTicket);
    setActiveTicketId(ticketId);
    setIsSubmitting(false);
    orchestrator.verifyUserReport(newTicket);
  };


  const handleUseCurrentLocation = async () => {
    try {
      setLocationPending(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCurrentCoordinates({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const reverse = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const place = reverse[0];
      if (place) {
        const resolved = [place.name, place.street, place.city]
          .filter(Boolean)
          .join(", ");
        setDescription((prev) =>
          prev ? `${prev} — ${resolved}` : resolved,
        );
      }
    } finally {
      setLocationPending(false);
    }
  };

  const handleReset = () => {
    setDescription("");
    setParsedReport(null);
    setCurrentCoordinates(null);
    setPickedCoordinates(null);
    setImageUri(null);
    setImageBase64(null);
    setSelectedCategory(null);
    setSelectedSeverity(null);
    setActiveTicketId(null);
  };

  // ─── RESULTS SCREEN ────────────────────────────────────────────────────────
  if (activeTicket) {
    const isCorroborated = activeTicket.status === "corroborated";
    const isPartial = activeTicket.status === "partial";
    const isUnverified = activeTicket.status === "unverified";
    const isVerifying = activeTicket.status === "verifying";
    const stage = activeTicket.verificationStage ??
      (isVerifying ? "classifying" : activeTicket.status);
    const stageIndex = Math.max(
      0,
      VERIFICATION_STEPS.indexOf(stage as any),
    );

    let statusColor = "#F59E0B";
    let statusText = isVerifying ? "Processing..." : "Verifying";
    let statusIcon: any = "time-outline";
    let statusBg = "#F59E0B20";

    if (isCorroborated) {
      statusColor = "#10B981";
      statusText = "Confirmed";
      statusIcon = "shield-checkmark";
      statusBg = "#10B98120";
    } else if (isPartial) {
      statusColor = "#F59E0B";
      statusText = "Partially Confirmed";
      statusIcon = "alert-circle";
      statusBg = "#F59E0B20";
    } else if (isUnverified) {
      statusColor = "#6B7280";
      statusText = "Could Not Confirm";
      statusIcon = "help-circle";
      statusBg = "#6B728020";
    }

    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top", "left", "right"]}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: tabBarHeight + 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Status Banner */}
          <View style={[styles.resultHero, { backgroundColor: statusBg, borderBottomColor: statusColor + "40" }]}>
            <View style={[styles.resultIconWrap, { backgroundColor: statusColor + "30", borderColor: statusColor + "60" }]}>
              <Ionicons name={statusIcon} size={44} color={statusColor} />
            </View>
            <Text style={[styles.resultTitle, { color: colors.textPrimary }]}>
              {isVerifying ? "Report Received" : isCorroborated ? "Report Confirmed!" : isPartial ? "Partially Confirmed" : "Under Review"}
            </Text>
            <Text style={[styles.resultSubtitle, { color: colors.textSecondary }]}>
              {isVerifying
                ? "Our system is verifying your report. This takes just a moment."
                : isCorroborated
                  ? "Your report has been verified and emergency services notified."
                  : isPartial
                    ? "Some evidence found. We'll continue monitoring."
                    : "We couldn't fully confirm this. It will be monitored."}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + "20", borderColor: statusColor + "60" }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusText}</Text>
            </View>
          </View>

          {/* Reference Card */}
          <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.resultRow}>
              <View style={[styles.resultIconSmall, { backgroundColor: colors.primaryGlow }]}>
                <Ionicons name="receipt-outline" size={16} color={colors.primary} />
              </View>
              <Text style={[styles.resultRowLabel, { color: colors.textSecondary }]}>Reference #</Text>
              <Text style={[styles.resultRowValue, { color: colors.textPrimary, fontFamily: Platform.OS === "ios" ? "Courier" : "monospace" }]}>
                {activeTicket.id}
              </Text>
            </View>
            <View style={[styles.resultDivider, { backgroundColor: colors.border }]} />
            <View style={styles.resultRow}>
              <View style={[styles.resultIconSmall, { backgroundColor: colors.primaryGlow }]}>
                <Ionicons name="location-outline" size={16} color={colors.primary} />
              </View>
              <Text style={[styles.resultRowLabel, { color: colors.textSecondary }]}>Location</Text>
              <Text style={[styles.resultRowValue, { color: colors.textPrimary }]} numberOfLines={1}>
                {activeTicket.location}
              </Text>
            </View>
            <View style={[styles.resultDivider, { backgroundColor: colors.border }]} />
            <View style={styles.resultRow}>
              <View style={[styles.resultIconSmall, { backgroundColor: colors.primaryGlow }]}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.primary} />
              </View>
              <Text style={[styles.resultRowLabel, { color: colors.textSecondary }]}>Category</Text>
              <Text style={[styles.resultRowValue, { color: colors.textPrimary, textTransform: "capitalize" }]}>
                {activeTicket.category}
              </Text>
            </View>
            {typeof activeTicket.confidence === "number" && (
              <>
                <View style={[styles.resultDivider, { backgroundColor: colors.border }]} />
                <View style={styles.resultRow}>
                  <View style={[styles.resultIconSmall, { backgroundColor: colors.primaryGlow }]}>
                    <Ionicons name="analytics-outline" size={16} color={colors.primary} />
                  </View>
                  <Text style={[styles.resultRowLabel, { color: colors.textSecondary }]}>Confidence</Text>
                  <Text style={[styles.resultRowValue, { color: statusColor, fontWeight: FontWeights.bold }]}>
                    {Math.round(activeTicket.confidence * 100)}%
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* AI Reasoning — shown to Operators OR when not verifying */}
          {activeTicket.reasoning && (isOperator || !isVerifying) && (
            <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.reasoningHeader}>
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={[styles.reasoningLabel, { color: colors.primary }]}>
                  {isOperator ? "AI Analysis" : "System Note"}
                </Text>
              </View>
              <Text style={[styles.reasoningText, { color: colors.textSecondary }]}>
                {activeTicket.reasoning}
              </Text>
            </View>
          )}

          {/* Processing Steps (shown to Operator, or while verifying for citizen) */}
          {(isOperator || isVerifying) && (
            <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                {isOperator ? "VERIFICATION PIPELINE" : "PROCESSING STEPS"}
              </Text>
              <View style={styles.pipelineGrid}>
                {VERIFICATION_STEPS.slice(0, 7).map((step, idx) => {
                  const done = idx <= stageIndex;
                  const current = idx === stageIndex && isVerifying;
                  return (
                    <View
                      key={step}
                      style={[
                        styles.pipelineChip,
                        {
                          backgroundColor: done ? colors.primaryGlow : colors.surfaceElevated,
                          borderColor: done ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      {current ? (
                        <ActivityIndicator size={10} color={colors.primary} />
                      ) : (
                        <Ionicons
                          name={(STEP_ICONS[step] as any) || "ellipse"}
                          size={10}
                          color={done ? colors.primary : colors.textMuted}
                        />
                      )}
                      <Text
                        style={[
                          styles.pipelineChipText,
                          { color: done ? colors.primary : colors.textMuted },
                        ]}
                      >
                        {step.charAt(0).toUpperCase() + step.slice(1)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Evidence — always shown when available */}
          {activeTicket.evidence && activeTicket.evidence.length > 0 && (
            <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                {isOperator ? "EVIDENCE COLLECTED" : "WHAT WE FOUND"}
              </Text>
              {activeTicket.evidence.map((item, i) => (
                <View key={i} style={styles.evidenceRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={statusColor}
                  />
                  <Text style={[styles.evidenceText, { color: colors.textSecondary }]}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Agent Trace — Operators only */}
          {isOperator && activeTrace && activeTrace.steps.length > 0 && (
            <View style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>AGENT TRACE</Text>
              {activeTrace.steps.slice(-5).map((step, i) => (
                <View key={i} style={styles.traceRow}>
                  <View style={[styles.traceNode, { backgroundColor: colors.primaryGlow }]}>
                    <Ionicons name="hardware-chip-outline" size={10} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.traceAction, { color: colors.primary }]}>{step.action}</Text>
                    <Text style={[styles.traceOutput, { color: colors.textMuted }]} numberOfLines={2}>{step.output}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.resultActions}>
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
              onPress={handleReset}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.textPrimary} />
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
                New Report
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── MAP PICKING SCREEN ────────────────────────────────────────────────────
  if (isMapPicking) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.mapPickHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.mapPickTitle, { color: colors.textPrimary }]}>
            Pin Incident Location
          </Text>
          <TouchableOpacity
            style={[styles.mapPickClose, { backgroundColor: colors.surfaceElevated }]}
            onPress={() => setIsMapPicking(false)}
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.mapPickHint, { color: colors.textSecondary, paddingHorizontal: Spacing.lg }]}>
          Tap on the map to pin the exact location of the incident
        </Text>
        <View style={{ flex: 1 }}>
          {MapView && (
            <MapView
              style={{ flex: 1 }}
              initialRegion={{
                latitude: currentCoordinates?.latitude || 33.6844,
                longitude: currentCoordinates?.longitude || 73.0479,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }}
              onPress={(e: any) => setPickedCoordinates(e.nativeEvent.coordinate)}
            >
              {(pickedCoordinates || currentCoordinates) && (
                <Marker coordinate={pickedCoordinates || currentCoordinates} />
              )}
            </MapView>
          )}
          <View style={styles.mapPickFooter}>
            {pickedCoordinates ? (
              <View style={[styles.coordPill, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="location" size={14} color={colors.primary} />
                <Text style={[styles.coordText, { color: colors.textSecondary }]}>
                  {pickedCoordinates.latitude.toFixed(4)}, {pickedCoordinates.longitude.toFixed(4)}
                </Text>
              </View>
            ) : (
              <View style={[styles.coordPill, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.coordText, { color: colors.textMuted }]}>No pin dropped yet</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.mapConfirmBtn, { backgroundColor: pickedCoordinates ? colors.primary : colors.surfaceElevated }]}
              onPress={() => setIsMapPicking(false)}
            >
              <Text style={[styles.mapConfirmText, { color: pickedCoordinates ? "#fff" : colors.textMuted }]}>
                {pickedCoordinates ? "Confirm Location" : "Skip"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ─── MAIN REPORT FORM ─────────────────────────────────────────────────────
  // Step 2: Confirm AI extraction
  if (parsedReport) {
    const severityColor =
      SeverityColors[parsedReport.severity as keyof typeof SeverityColors] ||
      "#F59E0B";
    const catInfo = CRISIS_CATEGORIES.find((c) => c.key === parsedReport.category);

    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top", "left", "right"]}
      >
        <View style={[styles.formHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => setParsedReport(null)} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.formHeaderTitle, { color: colors.textPrimary }]}>
            Confirm Report
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: tabBarHeight + 40, paddingHorizontal: Spacing.lg }}
          showsVerticalScrollIndicator={false}
        >
          {/* Category banner */}
          <View style={[styles.confirmCategoryBanner, { backgroundColor: (catInfo?.color || colors.primary) + "18", borderColor: (catInfo?.color || colors.primary) + "40" }]}>
            <View style={[styles.confirmCategoryIcon, { backgroundColor: catInfo?.color || colors.primary }]}>
              <Ionicons name={(catInfo?.icon as any) || "alert-circle"} size={28} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.confirmCategoryLabel, { color: colors.textMuted }]}>
                {isOperator ? "AI Detected Category" : "Incident Type"}
              </Text>
              <Text style={[styles.confirmCategoryValue, { color: colors.textPrimary }]}>
                {parsedReport.category.charAt(0).toUpperCase() + parsedReport.category.slice(1)}
              </Text>
            </View>
            <View style={[styles.severityTag, { backgroundColor: severityColor + "20", borderColor: severityColor + "60" }]}>
              <Text style={[styles.severityTagText, { color: severityColor }]}>
                {parsedReport.severity.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Details */}
          <View style={[styles.confirmCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.confirmRow}>
              <Ionicons name="location" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.confirmFieldLabel, { color: colors.textMuted }]}>Location Detected</Text>
                <Text style={[styles.confirmFieldValue, { color: colors.textPrimary }]}>{parsedReport.location}</Text>
              </View>
            </View>
            {pickedCoordinates && (
              <>
                <View style={[styles.confirmRowDivider, { backgroundColor: colors.border }]} />
                <View style={styles.confirmRow}>
                  <Ionicons name="pin" size={18} color="#10B981" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.confirmFieldLabel, { color: colors.textMuted }]}>Pinned on Map</Text>
                    <Text style={[styles.confirmFieldValue, { color: "#10B981" }]}>
                      {pickedCoordinates.latitude.toFixed(5)}, {pickedCoordinates.longitude.toFixed(5)}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* Attached image */}
          {imageUri && (
            <View style={{ marginBottom: Spacing.md }}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginBottom: 8 }]}>
                ATTACHED PHOTO
              </Text>
              <Image
                source={{ uri: imageUri }}
                style={styles.confirmImage}
                resizeMode="cover"
              />
            </View>
          )}

          {/* Description preview */}
          <View style={[styles.confirmCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.confirmFieldLabel, { color: colors.textMuted }]}>YOUR REPORT</Text>
            <Text style={[styles.confirmDescText, { color: colors.textPrimary }]}>{description}</Text>
          </View>

          {isOperator && (
            <View style={[styles.operatorNote, { backgroundColor: colors.primaryGlow, borderColor: colors.primary + "40" }]}>
              <Ionicons name="sparkles" size={14} color={colors.primary} />
              <Text style={[styles.operatorNoteText, { color: colors.primary }]}>
                AI extracted category, severity, and location from your description.
              </Text>
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.confirmActions}>
            <TouchableOpacity
              style={[styles.editBtn, { borderColor: colors.border }]}
              onPress={() => setParsedReport(null)}
            >
              <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
              <Text style={[styles.editBtnText, { color: colors.textSecondary }]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 }]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="send" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Submit Report</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── STEP 1: Description Input ────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={[styles.formHeader, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.formHeaderTitle, { color: colors.textPrimary }]}>
              Report Incident
            </Text>
            <Text style={[styles.formHeaderSub, { color: colors.textSecondary }]}>
              {isOperator ? "AI-Assisted Incident Classification" : "Help your community stay safe"}
            </Text>
          </View>
          <View style={[styles.emergencyBadge, { backgroundColor: "#EF444418", borderColor: "#EF444440" }]}>
            <View style={styles.liveDot} />
            <Text style={styles.emergencyText}>LIVE</Text>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: tabBarHeight + 60 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Big media buttons */}
          <View style={styles.mediaRow}>
            <TouchableOpacity
              style={[styles.mediaBtn, { backgroundColor: colors.surface, borderColor: imageUri ? colors.primary : colors.border }]}
              onPress={pickImage}
            >
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.mediaBtnImage} />
              ) : (
                <View style={styles.mediaBtnContent}>
                  <View style={[styles.mediaBtnIcon, { backgroundColor: "#3B82F618" }]}>
                    <Ionicons name="camera" size={28} color="#3B82F6" />
                  </View>
                  <Text style={[styles.mediaBtnLabel, { color: colors.textPrimary }]}>Add Photo</Text>
                  <Text style={[styles.mediaBtnSub, { color: colors.textMuted }]}>Tap to capture or upload</Text>
                </View>
              )}
              {imageUri && (
                <TouchableOpacity
                  style={styles.removeImageOverlay}
                  onPress={() => { setImageUri(null); setImageBase64(null); }}
                >
                  <Ionicons name="close-circle" size={26} color="#EF4444" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.mediaBtn, { backgroundColor: colors.surface, borderColor: pickedCoordinates ? "#10B981" : colors.border }]}
              onPress={() => setIsMapPicking(true)}
            >
              <View style={styles.mediaBtnContent}>
                <View style={[styles.mediaBtnIcon, { backgroundColor: pickedCoordinates ? "#10B98118" : "#8B5CF618" }]}>
                  <Ionicons name="map" size={28} color={pickedCoordinates ? "#10B981" : "#8B5CF6"} />
                </View>
                <Text style={[styles.mediaBtnLabel, { color: colors.textPrimary }]}>
                  {pickedCoordinates ? "Location Set ✓" : "Pin Location"}
                </Text>
                <Text style={[styles.mediaBtnSub, { color: colors.textMuted }]}>
                  {pickedCoordinates
                    ? `${pickedCoordinates.latitude.toFixed(3)}, ${pickedCoordinates.longitude.toFixed(3)}`
                    : "Tap to pin on map"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Description */}
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>DESCRIBE THE INCIDENT</Text>
          <TextInput
            style={[
              styles.descriptionInput,
              {
                backgroundColor: colors.surface,
                color: colors.textPrimary,
                borderColor: description.length > 10 ? colors.primary : colors.border,
              },
            ]}
            placeholder="E.g., There is heavy flooding near G-10 Markaz. Multiple cars are stuck and water level is rising fast."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={5}
            value={description}
            onChangeText={setDescription}
            textAlignVertical="top"
          />

          {/* Quick location */}
          <TouchableOpacity
            style={[styles.gpsRow, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
            onPress={handleUseCurrentLocation}
          >
            <View style={[styles.gpsIcon, { backgroundColor: locationPending ? colors.primaryGlow : "#10B98118" }]}>
              {locationPending ? (
                <ActivityIndicator size={14} color={colors.primary} />
              ) : (
                <Ionicons name="locate" size={16} color="#10B981" />
              )}
            </View>
            <Text style={[styles.gpsLabel, { color: colors.textSecondary }]}>
              {currentCoordinates
                ? "✓ Your location appended"
                : locationPending
                  ? "Getting your location..."
                  : "Append my current location"}
            </Text>
          </TouchableOpacity>

          {/* Category quick pick */}
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>INCIDENT TYPE (OPTIONAL)</Text>
          <View style={styles.categoryGrid}>
            {CRISIS_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected ? cat.color + "20" : colors.surface,
                      borderColor: isSelected ? cat.color : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedCategory(isSelected ? null : cat.key)}
                >
                  <Ionicons name={cat.icon as any} size={18} color={isSelected ? cat.color : colors.textSecondary} />
                  <Text style={[styles.categoryChipText, { color: isSelected ? cat.color : colors.textSecondary }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Submit button */}
          <TouchableOpacity
            style={[
              styles.mainSubmitBtn,
              {
                backgroundColor: description.length > 10 ? colors.primary : colors.surfaceElevated,
              },
            ]}
            onPress={handleAnalyzeAndSubmit}
            disabled={description.length <= 10 || isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <ActivityIndicator color="#fff" />
                <Text style={styles.mainSubmitText}>Analyzing...</Text>
              </>
            ) : (
              <>
                <Ionicons
                  name="send"
                  size={20}
                  color={description.length > 10 ? "#fff" : colors.textMuted}
                />
                <Text style={[styles.mainSubmitText, { color: description.length > 10 ? "#fff" : colors.textMuted }]}>
                  Submit Report
                </Text>
              </>
            )}
          </TouchableOpacity>

          {isOperator && (
            <Text style={[styles.operatorHint, { color: colors.textMuted }]}>
              ✦ AI will auto-classify the category, severity, and location from your description
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Form header
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  backBtn: { padding: 4, marginRight: 4 },
  formHeaderTitle: { fontSize: FontSizes.xl, fontWeight: FontWeights.bold },
  formHeaderSub: { fontSize: FontSizes.sm, marginTop: 2 },
  emergencyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#EF4444",
  },
  emergencyText: {
    fontSize: 10,
    fontWeight: FontWeights.bold,
    color: "#EF4444",
    letterSpacing: 1,
  },

  // Media buttons
  mediaRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  mediaBtn: {
    flex: 1,
    height: 130,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    overflow: "hidden",
    position: "relative",
  },
  mediaBtnContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: Spacing.sm,
  },
  mediaBtnIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  mediaBtnLabel: { fontSize: FontSizes.sm, fontWeight: FontWeights.semibold },
  mediaBtnSub: { fontSize: 10, textAlign: "center" },
  mediaBtnImage: { width: "100%", height: "100%", resizeMode: "cover" },
  removeImageOverlay: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "#fff",
    borderRadius: 13,
  },

  // Fields
  fieldLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  descriptionInput: {
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    fontSize: FontSizes.md,
    minHeight: 130,
    lineHeight: 22,
    marginBottom: Spacing.sm,
  },

  // GPS Row
  gpsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  gpsIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  gpsLabel: { fontSize: FontSizes.sm },

  // Category chips
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.round,
    borderWidth: 1.5,
  },
  categoryChipText: { fontSize: FontSizes.sm, fontWeight: FontWeights.medium },

  // Main submit
  mainSubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.sm,
  },
  mainSubmitText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: "#fff",
  },
  operatorHint: {
    fontSize: FontSizes.xs,
    textAlign: "center",
    marginBottom: Spacing.md,
  },

  // Map pick screen
  mapPickHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  mapPickTitle: { fontSize: FontSizes.lg, fontWeight: FontWeights.bold },
  mapPickClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  mapPickHint: { fontSize: FontSizes.sm, marginVertical: Spacing.sm },
  mapPickFooter: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    gap: Spacing.sm,
  },
  coordPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignSelf: "center",
  },
  coordText: { fontSize: FontSizes.xs },
  mapConfirmBtn: {
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
    alignItems: "center",
  },
  mapConfirmText: { fontSize: FontSizes.lg, fontWeight: FontWeights.bold },

  // Confirm (Step 2) screen
  confirmCategoryBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  confirmCategoryIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCategoryLabel: { fontSize: FontSizes.xs, fontWeight: FontWeights.medium },
  confirmCategoryValue: { fontSize: FontSizes.xl, fontWeight: FontWeights.bold, marginTop: 2 },
  severityTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  severityTagText: { fontSize: FontSizes.xs, fontWeight: FontWeights.bold, letterSpacing: 0.5 },
  confirmCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  confirmRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
  confirmRowDivider: { height: 1, marginVertical: Spacing.xs },
  confirmFieldLabel: { fontSize: FontSizes.xs, fontWeight: FontWeights.medium, letterSpacing: 0.5, marginBottom: 2 },
  confirmFieldValue: { fontSize: FontSizes.md, fontWeight: FontWeights.medium },
  confirmImage: { width: "100%", height: 180, borderRadius: BorderRadius.lg },
  confirmDescText: { fontSize: FontSizes.md, lineHeight: 22 },
  operatorNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  operatorNoteText: { fontSize: FontSizes.xs, flex: 1 },
  confirmActions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
  },
  editBtnText: { fontSize: FontSizes.md, fontWeight: FontWeights.medium },
  submitBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
  },
  submitBtnText: { fontSize: FontSizes.lg, fontWeight: FontWeights.bold, color: "#fff" },

  // Results screen
  resultHero: {
    alignItems: "center",
    padding: Spacing.xl,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  resultIconWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  resultTitle: { fontSize: FontSizes.xxl, fontWeight: FontWeights.heavy, textAlign: "center" },
  resultSubtitle: { fontSize: FontSizes.md, textAlign: "center", lineHeight: 22, maxWidth: "80%" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusBadgeText: { fontSize: FontSizes.sm, fontWeight: FontWeights.bold },
  resultCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  resultRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  resultIconSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  resultRowLabel: { flex: 1, fontSize: FontSizes.sm },
  resultRowValue: { fontSize: FontSizes.sm, maxWidth: "50%", textAlign: "right" },
  resultDivider: { height: 1 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: FontWeights.bold,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  reasoningHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  reasoningLabel: { fontSize: FontSizes.xs, fontWeight: FontWeights.semibold },
  reasoningText: { fontSize: FontSizes.sm, lineHeight: 20, fontStyle: "italic" },
  pipelineGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  pipelineChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  pipelineChipText: { fontSize: 10, fontWeight: FontWeights.medium },
  evidenceRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  evidenceText: { flex: 1, fontSize: FontSizes.sm, lineHeight: 20 },
  traceRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
  traceNode: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  traceAction: { fontSize: FontSizes.xs, fontWeight: FontWeights.semibold },
  traceOutput: { fontSize: FontSizes.xs, lineHeight: 16, marginTop: 1 },
  resultActions: {
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
  },
  secondaryBtnText: { fontSize: FontSizes.md, fontWeight: FontWeights.medium },
});
