/**
 * Dashboard Screen — AlertIQ Command Center
 * Shows live crisis overview, stats, active alerts, and signal feed
 */

import { AgentInfo, CrisisTypes } from "@/constants/crisisTypes";
import {
    BorderRadius,
    FontSizes,
    FontWeights,
    SeverityColors,
    Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import type { WeatherData } from "@/services/agents/types";
import { getWeatherData } from "@/services/api/weatherApi";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { Redirect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    Dimensions,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import Zustand stores and Agent Orchestrator
import type { AgentName } from "@/constants/crisisTypes";
import { orchestrator } from "@/services/agents/AgentOrchestrator";
import { MockDataGeneratorAgent } from "@/services/agents/MockDataGeneratorAgent";
import type { ActionPlan } from "@/services/agents/types";
import { useAgentStore } from "@/store/agentStore";
import { useCrisisStore } from "@/store/crisisStore";
import { useReportStore } from "@/store/reportStore";
import { useSignalStore } from "@/store/signalStore";
import { useAuthStore } from "@/store/authStore";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ─── Mock Data for Demo ──────────────────────────────────────────
const MOCK_STATS = {
  activeCrises: 3,
  signalsProcessed: 247,
  actionsTaken: 18,
  avgResponseTime: "4.2 min",
};

const MOCK_CRISES = [
  {
    id: "crisis-001",
    type: "flood",
    title: "Urban Flooding — G-10 Sector",
    titleUrdu: "شہری سیلاب — جی-10 سیکٹر",
    location: "G-10 Markaz, Islamabad",
    severity: "critical" as const,
    confidence: 0.92,
    time: Date.now() - 1800000,
    actionCount: 7,
    signalCount: 15,
    status: "active" as const,
  },
  {
    id: "crisis-002",
    type: "accident",
    title: "Multi-Vehicle Collision — IJP Road",
    titleUrdu: "کئی گاڑیوں کا ٹکراؤ — آئی جے پی روڈ",
    location: "IJP Road, near Faizabad",
    severity: "high" as const,
    confidence: 0.87,
    time: Date.now() - 3600000,
    actionCount: 4,
    signalCount: 8,
    status: "active" as const,
  },
  {
    id: "crisis-003",
    type: "roadBlock",
    title: "Road Blockage — Blue Area",
    titleUrdu: "سڑک بندش — بلیو ایریا",
    location: "Jinnah Avenue, Blue Area",
    severity: "medium" as const,
    confidence: 0.78,
    time: Date.now() - 7200000,
    actionCount: 2,
    signalCount: 5,
    status: "monitoring" as const,
  },
];

const MOCK_SIGNALS = [
  {
    id: "s1",
    source: "social_media",
    text: "G-10 mein pani bhar gaya hai, gaariyan phans gayi hain 😰 #IslamabadFloods",
    time: Date.now() - 300000,
    severity: "high" as const,
  },
  {
    id: "s2",
    source: "weather",
    text: "SEVERE WEATHER ALERT: Heavy rainfall warning for Islamabad/Rawalpindi — 87mm expected",
    time: Date.now() - 600000,
    severity: "critical" as const,
  },
  {
    id: "s3",
    source: "traffic",
    text: "Traffic congestion spike detected on IJP Road — 92% congestion level",
    time: Date.now() - 900000,
    severity: "high" as const,
  },
  {
    id: "s4",
    source: "user_report",
    text: "Sadak band hai Faizabad ke paas, bohot zyada jam hai — koi alternate route batao",
    time: Date.now() - 1200000,
    severity: "medium" as const,
  },
  {
    id: "s5",
    source: "emergency",
    text: "Rescue 1122 dispatched Unit 7 to G-10 flooding zone — ETA 8 minutes",
    time: Date.now() - 1500000,
    severity: "high" as const,
  },
  {
    id: "s6",
    source: "news",
    text: "Flash flooding reported in G-10, Islamabad — authorities issue emergency advisory",
    time: Date.now() - 1800000,
    severity: "medium" as const,
  },
];

const sourceIcons: Record<string, { icon: string; color: string }> = {
  social_media: { icon: "logo-reddit", color: "#FF4500" },
  weather: { icon: "rainy", color: "#06B6D4" },
  traffic: { icon: "car", color: "#F59E0B" },
  user_report: { icon: "person", color: "#8B5CF6" },
  emergency: { icon: "medkit", color: "#EF4444" },
  news: { icon: "newspaper", color: "#3B82F6" },
};

function formatTimeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function DashboardScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const profile = useAuthStore((state) => state.profile);

  // If citizen navigates here, bounce them to the map
  if (profile?.role === 'citizen') {
    return <Redirect href="/map" />;
  }
  const [refreshing, setRefreshing] = useState(false);
  const [currentWeather, setCurrentWeather] = useState<WeatherData | null>(
    null,
  );

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Permission to access location was denied");
          const data = await getWeatherData("normal");
          setCurrentWeather(data);
          return;
        }

        let location = await Location.getCurrentPositionAsync({});
        const data = await getWeatherData("normal", {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          name: "Current Location",
        });
        setCurrentWeather(data);
      } catch (error) {
        console.error("Error fetching location weather:", error);
        getWeatherData("normal").then(setCurrentWeather).catch(console.error);
      }
    })();
  }, []);

  // Hook into agent pipeline execution state
  const { pipelineStatus, currentAgent, completedAgents } = useAgentStore();
  const pipelineActive = pipelineStatus === "running";

  // Select store states
  const storeCrises = useCrisisStore((state) => state.activeCrises);
  const storeSignals = useSignalStore((state) => state.signals);
  const actionPlans = useCrisisStore((state) => state.actionPlans);
  const reports = useReportStore((state) => state.reports);

  // Calculate dynamic stats
  const activeCrisesCount =
    storeCrises.length > 0 ? storeCrises.length : MOCK_STATS.activeCrises;
  const signalsProcessedCount =
    storeSignals.length > 0 ? storeSignals.length : MOCK_STATS.signalsProcessed;
  const actionsTakenCount =
    Object.values(actionPlans).reduce(
      (sum, plan) => sum + plan.actions.length,
      0,
    ) || MOCK_STATS.actionsTaken;

  const displayCrises = storeCrises.length > 0 ? storeCrises : MOCK_CRISES;
  const displaySignals = storeSignals.length > 0 ? storeSignals : MOCK_SIGNALS;
  const recentReports = reports.slice(0, 3);
  const reportCounts = reports.reduce(
    (acc, report) => {
      acc[report.status] += 1;
      return acc;
    },
    { verifying: 0, corroborated: 0, partial: 0, unverified: 0 },
  );

  // Normalization Helpers
  const normalizeCrisisForUI = (
    crisis: any,
    plans: Record<string, ActionPlan>,
  ) => {
    const plan = plans[crisis.id];
    const actionCount = plan ? plan.actions.length : (crisis.actionCount ?? 0);
    return {
      id: crisis.id,
      type: crisis.type || "flood",
      title: crisis.title,
      titleUrdu: crisis.titleUrdu || crisis.title,
      location:
        typeof crisis.location === "object"
          ? crisis.location.name
          : crisis.location,
      severity: crisis.severity,
      confidence: crisis.confidence || 0.9,
      time:
        typeof crisis.startTime === "string"
          ? Date.parse(crisis.startTime)
          : crisis.time || Date.now(),
      actionCount: actionCount,
      signalCount:
        crisis.signalCount || (crisis.signals ? crisis.signals.length : 0),
      status: crisis.status || "active",
    };
  };

  const normalizeSignalForUI = (signal: any) => {
    return {
      id: signal.id,
      source: signal.source || "social_media",
      text: signal.content || signal.text || "",
      time:
        typeof signal.timestamp === "string"
          ? Date.parse(signal.timestamp)
          : signal.time || Date.now(),
      severity: signal.severity || "medium",
    };
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleRunPipeline = async () => {
    if (pipelineActive) return;

    try {
      // 1. Generate realistic signals for the scenario
      const generator = new MockDataGeneratorAgent("session-" + Date.now());
      // Randomly select a scenario (flood, heatwave, accident)
      const scenarios = ["flood", "heatwave", "accident"] as const;
      const selectedScenario =
        scenarios[Math.floor(Math.random() * scenarios.length)];

      const config = {
        scenario: selectedScenario,
        intensity: "high" as const,
        location: { name: "Islamabad", latitude: 33.6844, longitude: 73.0479 },
        timeOfDay: "afternoon" as const,
      };

      const { rawSignals } = await generator.generateScenarioData(config);

      // 2. Run the orchestrator pipeline (runs completely asynchronously, updates store automatically)
      // We don't await blocking UI, the agentStore hooks will drive the running state
      orchestrator.runFullPipeline(rawSignals);
    } catch (error) {
      console.error("Pipeline run failed:", error);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            AlertIQ
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            Crisis Intelligence Command Center
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[
              styles.headerButton,
              { backgroundColor: colors.surfaceElevated },
            ]}
            onPress={() => router.push("/agent/workflow" as any)}
          >
            <Ionicons name="git-network" size={20} color={colors.primary} />
          </TouchableOpacity>
          <View
            style={[
              styles.liveIndicator,
              { backgroundColor: colors.dangerGlow },
            ]}
          >
            <View
              style={[styles.liveDot, { backgroundColor: colors.danger }]}
            />
            <Text style={[styles.liveText, { color: colors.danger }]}>
              LIVE
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Real Weather Widget */}
        {currentWeather && (
          <View
            style={{
              marginHorizontal: Spacing.md,
              marginTop: Spacing.md,
              padding: Spacing.md,
              backgroundColor: colors.surface,
              borderRadius: BorderRadius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Ionicons name="partly-sunny" size={36} color="#06B6D4" />
            <View style={{ marginLeft: Spacing.md }}>
              <Text
                style={{
                  color: colors.textPrimary,
                  fontSize: FontSizes.lg,
                  fontWeight: FontWeights.bold,
                }}
              >
                {currentWeather.temperature}°C —{" "}
                {currentWeather.condition.charAt(0).toUpperCase() +
                  currentWeather.condition.slice(1)}
              </Text>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: FontSizes.sm,
                  marginTop: 2,
                }}
              >
                📍 {currentWeather.location.name} • Wind:{" "}
                {currentWeather.windSpeed}km/h • Humidity:{" "}
                {currentWeather.humidity}%
              </Text>
            </View>
          </View>
        )}

        {/* Citizen Verification Panel */}
        <View
          style={[
            styles.verificationPanel,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.verificationHeader}>
            <View>
              <Text style={[styles.panelTitle, { color: colors.textPrimary }]}>
                Citizen Verification
              </Text>
              <Text
                style={[styles.panelSubtitle, { color: colors.textSecondary }]}
              >
                Report corroboration is now visible in real time
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.panelAction, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/report" as any)}
            >
              <Ionicons name="create-outline" size={14} color="#FFF" />
              <Text style={styles.panelActionText}>New Report</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.verificationStats}>
            <VerificationStat
              label="Verifying"
              value={reportCounts.verifying}
              color="#F59E0B"
            />
            <VerificationStat
              label="Corroborated"
              value={reportCounts.corroborated}
              color="#10B981"
            />
            <VerificationStat
              label="Partial"
              value={reportCounts.partial}
              color="#F59E0B"
            />
            <VerificationStat
              label="Unverified"
              value={reportCounts.unverified}
              color="#6B7280"
            />
          </View>

          <View style={styles.recentReportsList}>
            {recentReports.length > 0 ? (
              recentReports.map((report) => {
                const badgeColor =
                  report.status === "corroborated"
                    ? "#10B981"
                    : report.status === "partial"
                      ? "#F59E0B"
                      : report.status === "verifying"
                        ? "#F59E0B"
                        : "#6B7280";

                return (
                  <View
                    key={report.id}
                    style={[styles.reportRow, { borderColor: colors.border }]}
                  >
                    <View
                      style={[
                        styles.reportDot,
                        { backgroundColor: badgeColor },
                      ]}
                    />
                    <View style={styles.reportTextCol}>
                      <Text
                        style={[
                          styles.reportTitle,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {report.category.toUpperCase()} • {report.location}
                      </Text>
                      <Text
                        style={[
                          styles.reportMeta,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {report.status.toUpperCase()} •{" "}
                        {report.reasoning || "Waiting for corroboration"}
                      </Text>
                    </View>
                    <Text
                      style={[styles.reportConfidence, { color: badgeColor }]}
                    >
                      {typeof report.confidence === "number"
                        ? `${Math.round(report.confidence * 100)}%`
                        : "..."}
                    </Text>
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyReportsState}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={colors.textMuted}
                />
                <Text
                  style={[
                    styles.emptyReportsText,
                    { color: colors.textSecondary },
                  ]}
                >
                  No citizen reports yet. Submit one to see corroboration here.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Stats Overview */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statsScroll}
          contentContainerStyle={styles.statsContainer}
        >
          <StatCard
            icon="alert-circle"
            label="Active Crises"
            value={activeCrisesCount.toString()}
            color="#EF4444"
            colors={colors}
          />
          <StatCard
            icon="pulse"
            label="Signals"
            value={signalsProcessedCount.toString()}
            color="#06B6D4"
            colors={colors}
          />
          <StatCard
            icon="checkmark-circle"
            label="Actions"
            value={actionsTakenCount.toString()}
            color="#10B981"
            colors={colors}
          />
          <StatCard
            icon="time"
            label="Avg Response"
            value={MOCK_STATS.avgResponseTime}
            color="#F59E0B"
            colors={colors}
          />
        </ScrollView>

        {/* Signal Sources */}
        <View
          style={[
            styles.sourcesBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            DATA SOURCES
          </Text>
          <View style={styles.sourcesRow}>
            {Object.entries(sourceIcons).map(([key, { icon, color }]) => (
              <View key={key} style={styles.sourceItem}>
                <Ionicons name={icon as any} size={16} color={color} />
                <View
                  style={[
                    styles.sourceStatusDot,
                    { backgroundColor: "#10B981" },
                  ]}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Run Pipeline Button */}
        <TouchableOpacity
          style={[
            styles.pipelineButton,
            {
              backgroundColor: pipelineActive
                ? colors.primaryGlow
                : colors.surface,
              borderColor: pipelineActive ? colors.primary : colors.border,
            },
          ]}
          onPress={handleRunPipeline}
          activeOpacity={0.7}
        >
          <View style={styles.pipelineButtonContent}>
            <Ionicons
              name={pipelineActive ? "sync" : "play-circle"}
              size={24}
              color={colors.primary}
            />
            <View style={styles.pipelineButtonText}>
              <Text
                style={[styles.pipelineTitle, { color: colors.textPrimary }]}
              >
                {pipelineActive
                  ? "Pipeline Running..."
                  : "Run Crisis Analysis Pipeline"}
              </Text>
              <Text
                style={[
                  styles.pipelineSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {pipelineActive
                  ? "Analyzing signals → Detecting crises → Planning response"
                  : "Ingest signals, detect crises, and plan coordinated response"}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </View>
          {pipelineActive && (
            <View style={styles.pipelineStages}>
              {["Ingestion", "Detection", "Planning", "Simulation"].map(
                (stage, i) => {
                  const agentStageNames: AgentName[] = [
                    "signal_ingestion",
                    "crisis_detection",
                    "action_planning",
                    "simulation",
                  ];
                  const isCompleted = completedAgents.includes(
                    agentStageNames[i],
                  );
                  const isActive = currentAgent === agentStageNames[i];
                  const stageColor = isCompleted
                    ? "#10B981"
                    : isActive
                      ? colors.primary
                      : colors.textMuted;

                  return (
                    <View key={stage} style={styles.pipelineStage}>
                      <View
                        style={[
                          styles.stageDot,
                          {
                            backgroundColor: stageColor,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.stageLabel,
                          {
                            color: stageColor,
                          },
                        ]}
                      >
                        {stage}
                      </Text>
                    </View>
                  );
                },
              )}
            </View>
          )}
        </TouchableOpacity>

        {/* Active Crises */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Active Crises
            </Text>
            <TouchableOpacity>
              <Text style={[styles.seeAll, { color: colors.primary }]}>
                See All
              </Text>
            </TouchableOpacity>
          </View>
          {displayCrises.map((crisis) => {
            const normalized = normalizeCrisisForUI(crisis, actionPlans);
            return (
              <CrisisCard
                key={normalized.id}
                crisis={normalized}
                colors={colors}
                onPress={() => router.push(`/crisis/${normalized.id}` as any)}
              />
            );
          })}
        </View>

        {/* Live Signal Feed */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Live Signal Feed
            </Text>
            <View style={styles.signalBadge}>
              <View
                style={[styles.signalDot, { backgroundColor: "#10B981" }]}
              />
              <Text
                style={[styles.signalCount, { color: colors.textSecondary }]}
              >
                {displaySignals.length} signals
              </Text>
            </View>
          </View>
          {displaySignals.map((signal) => {
            const normalized = normalizeSignalForUI(signal);
            return (
              <SignalItem
                key={normalized.id}
                signal={normalized}
                colors={colors}
              />
            );
          })}
        </View>

        {/* Agent Status Quick View */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Agent Status
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/agent/workflow" as any)}
            >
              <Text style={[styles.seeAll, { color: colors.primary }]}>
                View Pipeline
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={[
              styles.agentGrid,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {Object.entries(AgentInfo)
              .slice(0, 4)
              .map(([key, agent]) => (
                <View key={key} style={styles.agentItem}>
                  <View
                    style={[
                      styles.agentIcon,
                      { backgroundColor: agent.color + "20" },
                    ]}
                  >
                    <Ionicons
                      name={agent.icon as any}
                      size={18}
                      color={agent.color}
                    />
                  </View>
                  <Text
                    style={[styles.agentName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {agent.label}
                  </Text>
                  <Text style={[styles.agentStatus, { color: "#10B981" }]}>
                    Active
                  </Text>
                </View>
              ))}
          </View>
        </View>

        <View style={{ height: Platform.OS === "ios" ? 120 : 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-Components ────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  color,
  colors,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
  colors: any;
}) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.statIconBg, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
}

function VerificationStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.verificationStat,
        { backgroundColor: colors.surfaceElevated, borderColor: color + "40" },
      ]}
    >
      <Text style={[styles.verificationStatValue, { color }]}>{value}</Text>
      <Text
        style={[styles.verificationStatLabel, { color: colors.textSecondary }]}
      >
        {label}
      </Text>
    </View>
  );
}

function CrisisCard({
  crisis,
  colors,
  onPress,
}: {
  crisis: {
    id: string;
    type: string;
    title: string;
    titleUrdu?: string;
    location: string;
    severity: any;
    confidence: number;
    time: number;
    actionCount: number;
    signalCount: number;
    status: string;
  };
  verificationStat: {
    flexBasis: "48%";
    padding: Spacing.md;
    borderRadius: BorderRadius.lg;
    borderWidth: 1;
    gap: 2;
  };
  verificationStatValue: {
    fontSize: FontSizes.xl;
    fontWeight: FontWeights.bold;
  };
  verificationStatLabel: {
    fontSize: FontSizes.xs;
    fontWeight: FontWeights.medium;
    textTransform: "uppercase";
    letterSpacing: 0.5;
  };
  colors: any;
  onPress: () => void;
}) {
  const crisisType = CrisisTypes[crisis.type];
  const severityColor =
    SeverityColors[crisis.severity as keyof typeof SeverityColors] || "#6B7280";

  return (
    <TouchableOpacity
      style={[
        styles.crisisCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: severityColor,
          borderLeftWidth: 3,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.crisisHeader}>
        <View
          style={[
            styles.crisisIconBg,
            { backgroundColor: severityColor + "20" },
          ]}
        >
          <Ionicons
            name={(crisisType?.icon || "alert-circle") as any}
            size={20}
            color={severityColor}
          />
        </View>
        <View style={styles.crisisInfo}>
          <Text
            style={[styles.crisisTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {crisis.title}
          </Text>
          <Text
            style={[styles.crisisLocation, { color: colors.textSecondary }]}
          >
            <Ionicons name="location" size={12} color={colors.textSecondary} />{" "}
            {crisis.location}
          </Text>
        </View>
        <View
          style={[
            styles.severityPill,
            { backgroundColor: severityColor + "20" },
          ]}
        >
          <Text style={[styles.severityText, { color: severityColor }]}>
            {crisis.severity.toUpperCase()}
          </Text>
        </View>
      </View>
      <View style={styles.crisisFooter}>
        <View style={styles.crisisMetric}>
          <Ionicons name="analytics" size={14} color={colors.textMuted} />
          <Text style={[styles.crisisMetricText, { color: colors.textMuted }]}>
            {Math.round(crisis.confidence * 100)}% conf.
          </Text>
        </View>
        <View style={styles.crisisMetric}>
          <Ionicons name="flash" size={14} color={colors.textMuted} />
          <Text style={[styles.crisisMetricText, { color: colors.textMuted }]}>
            {crisis.actionCount} actions
          </Text>
        </View>
        <View style={styles.crisisMetric}>
          <Ionicons name="time" size={14} color={colors.textMuted} />
          <Text style={[styles.crisisMetricText, { color: colors.textMuted }]}>
            {formatTimeAgo(crisis.time)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function SignalItem({
  signal,
  colors,
}: {
  signal: (typeof MOCK_SIGNALS)[0];
  colors: any;
}) {
  const source = sourceIcons[signal.source];
  const severityColor = SeverityColors[signal.severity] || "#6B7280";

  return (
    <View
      style={[
        styles.signalItem,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View
        style={[
          styles.signalSourceIcon,
          { backgroundColor: source.color + "15" },
        ]}
      >
        <Ionicons name={source.icon as any} size={16} color={source.color} />
      </View>
      <View style={styles.signalContent}>
        <Text
          style={[styles.signalText, { color: colors.textPrimary }]}
          numberOfLines={2}
        >
          {signal.text}
        </Text>
        <Text style={[styles.signalTime, { color: colors.textMuted }]}>
          {formatTimeAgo(signal.time)}
        </Text>
      </View>
      <View
        style={[styles.signalSeverityDot, { backgroundColor: severityColor }]}
      />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.heavy,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  scrollView: {
    flex: 1,
  },
  // Stats
  statsScroll: {
    marginTop: Spacing.sm,
  },
  statsContainer: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  statCard: {
    width: (SCREEN_WIDTH - Spacing.xl * 2 - Spacing.md * 3) / 2.3,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // Sources Bar
  sourcesBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  sourcesRow: {
    flexDirection: "row",
    gap: Spacing.lg,
  },
  sourceItem: {
    position: "relative",
  },
  sourceStatusDot: {
    position: "absolute",
    top: -2,
    right: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  // Pipeline Button
  pipelineButton: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  pipelineButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  pipelineButtonText: {
    flex: 1,
  },
  pipelineTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  pipelineSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  pipelineStages: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  pipelineStage: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stageLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  verificationPanel: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  verificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  panelTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  panelSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  panelAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BorderRadius.round,
  },
  panelActionText: {
    color: "#FFF",
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  verificationStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  reportRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
  },
  reportDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  reportTextCol: {
    flex: 1,
  },
  reportTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  reportMeta: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  reportConfidence: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  emptyReportsState: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  emptyReportsText: {
    flex: 1,
    fontSize: FontSizes.sm,
  },
  // Sections
  section: {
    marginTop: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  seeAll: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  // Crisis Cards
  crisisCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  crisisHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  crisisIconBg: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  crisisInfo: {
    flex: 1,
    gap: 2,
  },
  crisisTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  crisisLocation: {
    fontSize: FontSizes.sm,
  },
  severityPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
  },
  severityText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  crisisFooter: {
    flexDirection: "row",
    marginTop: Spacing.md,
    gap: Spacing.lg,
  },
  crisisMetric: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  crisisMetricText: {
    fontSize: FontSizes.sm,
  },
  // Signal Feed
  signalBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  signalDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  signalCount: {
    fontSize: FontSizes.sm,
  },
  signalItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  signalSourceIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  signalContent: {
    flex: 1,
    gap: 2,
  },
  signalText: {
    fontSize: FontSizes.md,
    lineHeight: 20,
  },
  signalTime: {
    fontSize: FontSizes.xs,
  },
  signalSeverityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  // Agent Grid
  agentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  agentItem: {
    width: "47%",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  agentName: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    textAlign: "center",
  },
  agentStatus: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
});
