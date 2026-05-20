/**
 * Report Screen — Submit a Crisis Report
 * Multi-step form with text input, category selection, severity, and location
 */

import { CrisisTypeList } from "@/constants/crisisTypes";
import {
    BorderRadius,
    FontSizes,
    FontWeights,
    SeverityColors,
    Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { orchestrator } from "@/services/agents/AgentOrchestrator";
import { useAgentStore } from "@/store/agentStore";
import { ReportTicket, useReportStore } from "@/store/reportStore";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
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

const STEPS = ["Description", "Category", "Severity", "Location"];
const VERIFICATION_STEPS = [
  "submitted",
  "classifying",
  "geocoding",
  "weather",
  "traffic",
  "signal",
  "deciding",
  "corroborated",
  "partial",
  "unverified",
] as const;
const SEVERITY_OPTIONS = [
  {
    key: "low",
    label: "Low",
    labelUrdu: "کم",
    description: "Minor issue, no immediate danger",
  },
  {
    key: "medium",
    label: "Medium",
    labelUrdu: "درمیانہ",
    description: "Moderate concern, some disruption",
  },
  {
    key: "high",
    label: "High",
    labelUrdu: "زیادہ",
    description: "Serious situation, significant impact",
  },
  {
    key: "critical",
    label: "Critical",
    labelUrdu: "نازک",
    description: "Life-threatening emergency",
  },
] as const;

export default function ReportScreen() {
  const { colors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [severity, setSeverity] = useState<string>("medium");
  const [locationText, setLocationText] = useState("");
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
    ? (traces.find((trace) => trace.pipelineId === activeTicket.pipelineId) ??
      null)
    : null;

  const canProceed = () => {
    switch (step) {
      case 0:
        return description.trim().length > 10;
      case 1:
        return selectedType !== null;
      case 2:
        return severity !== null;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const handleSubmit = () => {
    setIsSubmitting(true);

    const ticketId = `rpt-${Date.now()}`;
    const newTicket: ReportTicket = {
      id: ticketId,
      description,
      category: selectedType || "unknown",
      severity,
      location: locationText || "Islamabad",
      coordinates: currentCoordinates,
      status: "verifying",
      verificationStage: "submitted",
      evidence: [],
      timestamp: Date.now(),
    };

    useReportStore.getState().addReport(newTicket);
    setActiveTicketId(ticketId);
    setIsSubmitting(false);

    // Trigger Agent Verification Pipeline in the background!
    orchestrator.verifyUserReport(newTicket);
  };

  const handleUseCurrentLocation = async () => {
    try {
      setLocationPending(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        return;
      }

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
        setLocationText(resolved || "Current location");
      } else {
        setLocationText("Current location");
      }
    } finally {
      setLocationPending(false);
    }
  };

  const handleReset = () => {
    setStep(0);
    setDescription("");
    setSelectedType(null);
    setSeverity("medium");
    setLocationText("");
    setActiveTicketId(null);
  };

  if (activeTicket) {
    const isCorroborated = activeTicket.status === "corroborated";
    const isPartial = activeTicket.status === "partial";
    const isUnverified = activeTicket.status === "unverified";
    const isVerifying = activeTicket.status === "verifying";
    const stage =
      activeTicket.verificationStage ??
      (isVerifying ? "classifying" : activeTicket.status);

    let statusColor = "#F59E0B"; // Amber
    let statusText = "Verifying...";
    let iconName = "shield-checkmark-outline";

    if (isCorroborated) {
      statusColor = "#10B981"; // Green
      statusText = "Corroborated";
      iconName = "checkmark-circle";
    } else if (isPartial) {
      statusColor = "#F59E0B"; // Amber
      statusText = "Partially Corroborated";
      iconName = "alert-circle";
    } else if (isUnverified) {
      statusColor = "#6B7280"; // Gray
      statusText = "Unverified";
      iconName = "close-circle";
    }

    const stageIndex = Math.max(
      0,
      VERIFICATION_STEPS.indexOf(stage as (typeof VERIFICATION_STEPS)[number]),
    );

    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top", "bottom", "left", "right"]}
      >
        <View style={styles.successContainer}>
          <View
            style={[
              styles.successIcon,
              { backgroundColor: statusColor + "20" },
            ]}
          >
            <Ionicons name={iconName as any} size={64} color={statusColor} />
          </View>
          <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
            {isVerifying
              ? "Report Received!"
              : isCorroborated
                ? "Report Verified!"
                : "Report Unverified"}
          </Text>
          <Text
            style={[styles.successSubtitle, { color: colors.textSecondary }]}
          >
            {isVerifying
              ? "We are corroborating your report right now."
              : isCorroborated
                ? "Emergency services have been notified."
                : isPartial
                  ? "We found some supporting evidence, but not enough to fully verify it yet."
                  : "We couldn't confirm this yet. It will be monitored."}
          </Text>

          <View
            style={[
              styles.pipelineCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.pipelineTitle, { color: colors.textPrimary }]}>
              Verification pipeline
            </Text>
            <View style={styles.pipelineSteps}>
              {VERIFICATION_STEPS.slice(0, 7).map((pipelineStep, index) => (
                <View
                  key={pipelineStep}
                  style={[
                    styles.pipelineStep,
                    {
                      backgroundColor:
                        index <= stageIndex
                          ? colors.primaryGlow
                          : colors.surfaceElevated,
                      borderColor:
                        index <= stageIndex ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pipelineStepText,
                      {
                        color:
                          index <= stageIndex
                            ? colors.primary
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    {pipelineStep}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* AI Reasoning Block */}
          {!isVerifying && activeTicket.reasoning && (
            <View
              style={{
                marginTop: 20,
                padding: 15,
                backgroundColor: colors.surfaceElevated,
                borderRadius: 10,
              }}
            >
              <Text
                style={{ color: colors.textSecondary, fontStyle: "italic" }}
              >
                " {activeTicket.reasoning} "
              </Text>
            </View>
          )}

          <View
            style={[
              styles.successCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                marginTop: 20,
              },
            ]}
          >
            <View style={styles.successRow}>
              <Ionicons name="document-text" size={18} color={colors.primary} />
              <Text
                style={[styles.successLabel, { color: colors.textSecondary }]}
              >
                Report ID
              </Text>
              <Text
                style={[styles.successValue, { color: colors.textPrimary }]}
              >
                {activeTicket.id.toUpperCase()}
              </Text>
            </View>
            <View style={styles.successRow}>
              <Ionicons name="git-network" size={18} color={colors.primary} />
              <Text
                style={[styles.successLabel, { color: colors.textSecondary }]}
              >
                Status
              </Text>
              <Text
                style={[
                  styles.successValue,
                  { color: statusColor, fontWeight: "bold" },
                ]}
              >
                {statusText}
              </Text>
            </View>
            {typeof activeTicket.confidence === "number" && (
              <View style={styles.successRow}>
                <Ionicons name="analytics" size={18} color={colors.primary} />
                <Text
                  style={[styles.successLabel, { color: colors.textSecondary }]}
                >
                  Confidence
                </Text>
                <Text
                  style={[styles.successValue, { color: colors.textPrimary }]}
                >
                  {Math.round(activeTicket.confidence * 100)}%
                </Text>
              </View>
            )}
          </View>

          {activeTicket.evidence && activeTicket.evidence.length > 0 && (
            <View
              style={[
                styles.evidenceCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text
                style={[styles.evidenceTitle, { color: colors.textPrimary }]}
              >
                Evidence
              </Text>
              {activeTicket.evidence.map((item) => (
                <View key={item} style={styles.evidenceItem}>
                  <Ionicons
                    name="checkmark-circle"
                    size={14}
                    color={statusColor}
                  />
                  <Text
                    style={[
                      styles.evidenceText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {activeTrace && activeTrace.steps.length > 0 && (
            <View
              style={[
                styles.evidenceCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text
                style={[styles.evidenceTitle, { color: colors.textPrimary }]}
              >
                Agent trace
              </Text>
              {activeTrace.steps.slice(-6).map((stepItem, index) => (
                <View
                  key={`${stepItem.action}-${index}`}
                  style={styles.traceItem}
                >
                  <Text style={[styles.traceAction, { color: colors.primary }]}>
                    {stepItem.action}
                  </Text>
                  <Text
                    style={[
                      styles.traceOutput,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {stepItem.output}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: colors.primary }]}
            onPress={handleReset}
          >
            <Text style={styles.resetButtonText}>Submit Another Report</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Report Crisis
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            بحران کی اطلاع دیں
          </Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          {STEPS.map((s, i) => (
            <View key={s} style={styles.progressStep}>
              <View
                style={[
                  styles.progressDot,
                  {
                    backgroundColor:
                      i <= step ? colors.primary : colors.surfaceElevated,
                    borderColor: i <= step ? colors.primary : colors.border,
                  },
                ]}
              >
                {i < step && (
                  <Ionicons name="checkmark" size={12} color="#fff" />
                )}
                {i === step && (
                  <Text style={styles.progressDotText}>{i + 1}</Text>
                )}
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  { color: i <= step ? colors.primary : colors.textMuted },
                ]}
              >
                {s}
              </Text>
              {i < STEPS.length - 1 && (
                <View
                  style={[
                    styles.progressLine,
                    {
                      backgroundColor:
                        i < step ? colors.primary : colors.border,
                    },
                  ]}
                />
              )}
            </View>
          ))}
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.xl }}
          showsVerticalScrollIndicator={false}
        >
          {/* Step 1: Description */}
          {step === 0 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
                What's happening?
              </Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                Describe the crisis in your own words. You can write in English,
                Urdu, or Roman Urdu.
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                    borderColor:
                      description.length > 10 ? colors.primary : colors.border,
                  },
                ]}
                placeholder="E.g., G-10 mein pani bhar gaya hai, gaariyan phans gayi hain..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={6}
                value={description}
                onChangeText={setDescription}
                textAlignVertical="top"
              />
              <Text style={[styles.charCount, { color: colors.textMuted }]}>
                {description.length} characters{" "}
                {description.length < 10 ? "(min 10)" : "✓"}
              </Text>
            </View>
          )}

          {/* Step 2: Category */}
          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
                Select Crisis Type
              </Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                Choose the category that best matches the situation
              </Text>
              <View style={styles.categoryGrid}>
                {CrisisTypeList.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor:
                          selectedType === type.id
                            ? colors.primaryGlow
                            : colors.surface,
                        borderColor:
                          selectedType === type.id
                            ? colors.primary
                            : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedType(type.id)}
                  >
                    <Ionicons
                      name={type.icon as any}
                      size={28}
                      color={
                        selectedType === type.id
                          ? colors.primary
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.categoryLabel,
                        {
                          color:
                            selectedType === type.id
                              ? colors.primary
                              : colors.textPrimary,
                        },
                      ]}
                    >
                      {type.label}
                    </Text>
                    <Text
                      style={[
                        styles.categoryLabelUrdu,
                        { color: colors.textMuted },
                      ]}
                    >
                      {type.labelUrdu}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Step 3: Severity */}
          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
                How severe is it?
              </Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                Select the severity level based on your assessment
              </Text>
              <View style={styles.severityList}>
                {SEVERITY_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.severityOption,
                      {
                        backgroundColor:
                          severity === opt.key
                            ? SeverityColors[
                                opt.key as keyof typeof SeverityColors
                              ] + "15"
                            : colors.surface,
                        borderColor:
                          severity === opt.key
                            ? SeverityColors[
                                opt.key as keyof typeof SeverityColors
                              ]
                            : colors.border,
                      },
                    ]}
                    onPress={() => setSeverity(opt.key)}
                  >
                    <View
                      style={[
                        styles.severityDot,
                        {
                          backgroundColor:
                            SeverityColors[
                              opt.key as keyof typeof SeverityColors
                            ],
                        },
                      ]}
                    />
                    <View style={styles.severityText}>
                      <View style={styles.severityLabelRow}>
                        <Text
                          style={[
                            styles.severityLabel,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {opt.label}
                        </Text>
                        <Text
                          style={[
                            styles.severityLabelUrdu,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {opt.labelUrdu}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.severityDescription,
                          { color: colors.textMuted },
                        ]}
                      >
                        {opt.description}
                      </Text>
                    </View>
                    {severity === opt.key && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={
                          SeverityColors[opt.key as keyof typeof SeverityColors]
                        }
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Step 4: Location */}
          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
                Location
              </Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                Enter the location of the crisis (or use current location)
              </Text>
              <TouchableOpacity
                style={[
                  styles.locationButton,
                  {
                    backgroundColor: colors.primaryGlow,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={handleUseCurrentLocation}
                disabled={locationPending}
              >
                <Ionicons name="navigate" size={20} color={colors.primary} />
                <Text
                  style={[styles.locationButtonText, { color: colors.primary }]}
                >
                  {locationPending ? "Locating..." : "Use Current Location"}
                </Text>
              </TouchableOpacity>
              <Text style={[styles.orText, { color: colors.textMuted }]}>
                — or enter manually —
              </Text>
              <TextInput
                style={[
                  styles.locationInput,
                  {
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                    borderColor: colors.border,
                  },
                ]}
                placeholder="E.g., G-10 Markaz, Islamabad"
                placeholderTextColor={colors.textMuted}
                value={locationText}
                onChangeText={setLocationText}
              />
              {/* Quick location chips */}
              <View style={styles.locationChips}>
                {[
                  "G-10 Markaz",
                  "F-8",
                  "Blue Area",
                  "Saddar",
                  "I-8",
                  "Faizabad",
                ].map((loc) => (
                  <TouchableOpacity
                    key={loc}
                    style={[
                      styles.locationChip,
                      {
                        backgroundColor:
                          locationText === loc
                            ? colors.primary
                            : colors.surfaceElevated,
                        borderColor:
                          locationText === loc ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setLocationText(loc)}
                  >
                    <Text
                      style={[
                        styles.locationChipText,
                        {
                          color:
                            locationText === loc
                              ? "#fff"
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {loc}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={{ height: Platform.OS === "ios" ? 140 : 120 }} />
        </ScrollView>

        {/* Navigation Buttons */}
        <View
          style={[
            styles.buttonBar,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          {step > 0 && (
            <TouchableOpacity
              style={[styles.backButton, { borderColor: colors.border }]}
              onPress={() => setStep(step - 1)}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={colors.textSecondary}
              />
              <Text
                style={[styles.backButtonText, { color: colors.textSecondary }]}
              >
                Back
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextButton,
              {
                backgroundColor: canProceed()
                  ? colors.primary
                  : colors.surfaceElevated,
                opacity: canProceed() ? 1 : 0.5,
              },
            ]}
            onPress={() => {
              if (step < STEPS.length - 1) {
                setStep(step + 1);
              } else {
                handleSubmit();
              }
            }}
            disabled={!canProceed() || isSubmitting}
          >
            <Text style={styles.nextButtonText}>
              {isSubmitting
                ? "Submitting..."
                : step === STEPS.length - 1
                  ? "Submit Report"
                  : "Next"}
            </Text>
            {!isSubmitting && (
              <Ionicons
                name={step === STEPS.length - 1 ? "send" : "arrow-forward"}
                size={18}
                color="#fff"
              />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.heavy,
  },
  headerSubtitle: {
    fontSize: FontSizes.md,
    marginTop: 2,
  },
  // Progress
  progressContainer: {
    flexDirection: "row",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    justifyContent: "space-between",
  },
  progressStep: {
    alignItems: "center",
    flex: 1,
    position: "relative",
  },
  progressDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  progressDotText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    color: "#fff",
  },
  progressLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    marginTop: 4,
  },
  progressLine: {
    position: "absolute",
    top: 14,
    left: "60%",
    right: "-40%",
    height: 2,
    zIndex: -1,
  },
  // Content
  content: { flex: 1 },
  stepContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  stepTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
  },
  stepDesc: {
    fontSize: FontSizes.md,
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  // Text Area
  textArea: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    fontSize: FontSizes.lg,
    minHeight: 150,
    lineHeight: 24,
  },
  charCount: {
    fontSize: FontSizes.sm,
    textAlign: "right",
    marginTop: Spacing.xs,
  },
  // Category Grid
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  categoryCard: {
    width: "30%",
    aspectRatio: 1,
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
  },
  categoryLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    textAlign: "center",
  },
  categoryLabelUrdu: {
    fontSize: FontSizes.xs,
    textAlign: "center",
  },
  // Severity
  severityList: {
    gap: Spacing.md,
  },
  severityOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  severityDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  severityText: { flex: 1 },
  severityLabelRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "center",
  },
  severityLabel: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  severityLabelUrdu: {
    fontSize: FontSizes.md,
  },
  severityDescription: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  // Location
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  locationButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  orText: {
    textAlign: "center",
    marginVertical: Spacing.md,
    fontSize: FontSizes.sm,
  },
  locationInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    fontSize: FontSizes.lg,
  },
  locationChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  locationChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  locationChipText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  // Buttons
  buttonBar: {
    flexDirection: "row",
    padding: Spacing.lg,
    paddingBottom: Platform.OS === "ios" ? 100 : 80,
    borderTopWidth: 1,
    gap: Spacing.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  backButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  nextButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  nextButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: "#fff",
  },
  // Success
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.lg,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.heavy,
  },
  successSubtitle: {
    fontSize: FontSizes.md,
    textAlign: "center",
    lineHeight: 22,
  },
  successCard: {
    width: "100%",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  successLabel: {
    flex: 1,
    fontSize: FontSizes.md,
  },
  pipelineCard: {
    width: "100%",
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  pipelineTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  pipelineSteps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  pipelineStep: {
    borderWidth: 1,
    borderRadius: BorderRadius.round,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  pipelineStepText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textTransform: "capitalize",
  },
  evidenceCard: {
    width: "100%",
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  evidenceTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  evidenceItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  evidenceText: {
    flex: 1,
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  traceItem: {
    gap: 2,
    paddingVertical: Spacing.xs,
  },
  traceAction: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  traceOutput: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  successValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  resetButton: {
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  resetButtonText: {
    color: "#fff",
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
});
