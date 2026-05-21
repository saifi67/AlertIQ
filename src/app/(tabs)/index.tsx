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
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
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
import { useAuthStore } from "@/store/authStore";
import { useCrisisStore } from "@/store/crisisStore";
import { useReportStore } from "@/store/reportStore";
import { useSignalStore } from "@/store/signalStore";
import { SIMULATION_SCENARIOS } from "@/data/simulationData";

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
  const tabBarHeight = useBottomTabBarHeight();
  const profile = useAuthStore((state) => state.profile);
  const defaultLocation = useAuthStore((state) => state.defaultLocation);
  const isCitizen = profile?.role === "citizen";
  const [refreshing, setRefreshing] = useState(false);
  const [currentWeather, setCurrentWeather] = useState<WeatherData | null>(null);
  const [cityName, setCityName] = useState<string>(defaultLocation?.name || "Your City");

  // --- Live Mock Streamer State ---
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamProgress, setStreamProgress] = useState(0);
  const [streamLogs, setStreamLogs] = useState<string[]>([]);
  const [streamIntervalId, setStreamIntervalId] = useState<any>(null);
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (streamIntervalId) {
        clearInterval(streamIntervalId);
      }
    };
  }, [streamIntervalId]);

  const injectEmergencyCallAsReport = (call: any) => {
    const ticket = {
      id: call.id,
      description: call.description,
      category: call.crisisType,
      severity: call.priority === 1 ? "critical" : call.priority === 2 ? "high" : "medium",
      location: call.location.name,
      coordinates: {
        latitude: call.location.latitude,
        longitude: call.location.longitude,
      },
      status: "verifying",
      verificationStage: "submitted",
      evidence: [],
      timestamp: call.timestamp,
      isMocked: true,
      authorId: "system",
      authorName: call.unit,
      authorEmail: "dispatch@rescue1122.gov.pk",
      votes: { upvotes: 0, downvotes: 0, unsure: 0, userVotes: {} },
    };
    useReportStore.getState().addReport(ticket as any);
  };

  const startStreaming = async () => {
    const unifiedScenario = SIMULATION_SCENARIOS.find((s) => s.id === "scenario-unified");
    if (!unifiedScenario) {
      setStreamLogs((prev) => [...prev, "[Error] Unified scenario configuration not found."]);
      return;
    }

    setIsStreaming(true);
    setStreamProgress(0);
    setStreamLogs([
      `[System] Starting Unified Twin-Cities Streamer...`,
      `[System] Clearing previous signal and crisis stores...`,
    ]);

    // Clear stores
    useCrisisStore.getState().clearAll();
    useSignalStore.getState().clearSignals();

    const postsToStream = unifiedScenario.posts;
    let index = 0;
    const accumulatedSignals: any[] = [];

    const intervalId = setInterval(async () => {
      if (index >= postsToStream.length) {
        clearInterval(intervalId);
        setIsStreaming(false);
        setStreamIntervalId(null);
        setStreamLogs((prev) => [
          ...prev,
          `[System] Stream complete! All 5 cases processed.`,
          `[System] 3 Valid Cases & 2 Fake Cases detected and clustered.`,
        ]);
        return;
      }

      const post = postsToStream[index];
      const newSignal = {
        id: post.id,
        source: post.source as any,
        content: post.content,
        timestamp: new Date(post.timestamp).toISOString(),
        metadata: {
          ground_truth_label: post.groundTruth,
          fake_rationale: post.fakeRationale || null,
          isMocked: true,
          author: post.author,
        },
        location: {
          latitude: post.location.latitude,
          longitude: post.location.longitude,
          name: post.location.name,
        },
      };

      accumulatedSignals.push(newSignal);

      // Inject matching emergency calls
      if (index === 0 && unifiedScenario.emergencyCalls[0]) {
        const call = unifiedScenario.emergencyCalls[0];
        injectEmergencyCallAsReport(call);
        setStreamLogs((prev) => [...prev, `🚨 [Emergency Call] ${call.callSign} from ${call.caller} dispatched to ${call.location.name}`]);
      }
      if (index === 3 && unifiedScenario.emergencyCalls[1]) {
        const call = unifiedScenario.emergencyCalls[1];
        injectEmergencyCallAsReport(call);
        setStreamLogs((prev) => [...prev, `🚨 [Emergency Call] ${call.callSign} from ${call.caller} dispatched to ${call.location.name}`]);
      }

      // Add to logs
      const cleanContent = post.content.length > 55 ? post.content.substring(0, 55) + "..." : post.content;
      setStreamLogs((prev) => [
        ...prev,
        `📡 [Signal Ingested] ${post.author} on ${post.source}: "${cleanContent}"`
      ]);

      setStreamProgress(index + 1);

      try {
        // Run full pipeline incrementally (do not clear stores)
        await orchestrator.runFullPipeline([...accumulatedSignals], false);
      } catch (err: any) {
        setStreamLogs((prev) => [...prev, `❌ [Pipeline Error] ${err?.message || "Execution error"}`]);
      }

      index++;
    }, 3000);

    setStreamIntervalId(intervalId);
  };

  const stopStreaming = () => {
    if (streamIntervalId) {
      clearInterval(streamIntervalId);
      setStreamIntervalId(null);
    }
    setIsStreaming(false);
    setStreamLogs((prev) => [...prev, `[System] Stream paused by Operator.`]);
  };

  const resetStream = () => {
    if (streamIntervalId) {
      clearInterval(streamIntervalId);
      setStreamIntervalId(null);
    }
    setIsStreaming(false);
    setStreamProgress(0);
    setStreamLogs([]);
    useCrisisStore.getState().clearAll();
    useSignalStore.getState().clearSignals();
  };

  useEffect(() => {
    (async () => {
      try {
        // Use default location if set, else GPS
        if (defaultLocation) {
          setCityName(defaultLocation.name);
          const data = await getWeatherData("normal", {
            latitude: defaultLocation.latitude,
            longitude: defaultLocation.longitude,
            name: defaultLocation.name,
          });
          setCurrentWeather(data);
          return;
        }

        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          const data = await getWeatherData("normal");
          setCurrentWeather(data);
          return;
        }

        let location = await Location.getCurrentPositionAsync({});
        // Try reverse geocode to get city
        try {
          const reverse = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
          if (reverse[0]?.city) setCityName(reverse[0].city);
        } catch {}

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
  }, [defaultLocation]);

  // Hook into agent pipeline execution state
  const { pipelineStatus, currentAgent, completedAgents, traces } = useAgentStore();
  const pipelineActive = pipelineStatus === "running";

  // Select store states
  const storeCrises = useCrisisStore((state) => state.activeCrises);
  const storeSignals = useSignalStore((state) => state.signals);
  const actionPlans = useCrisisStore((state) => state.actionPlans);
  const reports = useReportStore((state) => state.reports);

  const validCrises = storeCrises.filter((c) => c.status !== "fake");
  const fakeCrises = storeCrises.filter((c) => c.status === "fake");

  // Calculate dynamic stats
  const activeCrisesCount =
    storeCrises.length > 0 ? validCrises.length : MOCK_STATS.activeCrises;
  const signalsProcessedCount =
    storeSignals.length > 0 ? storeSignals.length : MOCK_STATS.signalsProcessed;
  const actionsTakenCount =
    Object.values(actionPlans).reduce(
      (sum, plan) => sum + plan.actions.length,
      0,
    ) || MOCK_STATS.actionsTaken;

  const displayCrises = storeCrises.length > 0 ? validCrises : MOCK_CRISES;
  const displaySignals = storeSignals.length > 0 ? storeSignals : MOCK_SIGNALS;
  const recentReports = [...reports]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 3);
  const reportCounts = reports.reduce(
    (acc, report) => {
      acc[report.status] += 1;
      return acc;
    },
    { verifying: 0, corroborated: 0, partial: 0, unverified: 0 },
  );

  // We will conditionally render the return statement below based on the role.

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

  const handleRunPipeline = () => {
    // Navigate to new simulation screen which uses static data + real APIs (no Gemini)
    router.push("/crisis/simulation" as any);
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
            {profile?.role === "citizen"
              ? "Community Alerts & Safety Feed"
              : "Crisis Intelligence Command Center"}
          </Text>
        </View>
        <View style={styles.headerRight}>
          {profile?.role === "operator" && (
            <TouchableOpacity
              style={[
                styles.headerButton,
                { backgroundColor: colors.surfaceElevated },
              ]}
              onPress={() => router.push("/agent/workflow" as any)}
            >
              <Ionicons name="git-network" size={20} color={colors.primary} />
            </TouchableOpacity>
          )}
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
        contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.xl }}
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
            style={[
              styles.weatherWidget,
              { backgroundColor: isDark ? "#1E293B" : "#EFF6FF", borderColor: isDark ? "#334155" : "#BFDBFE" },
            ]}
          >
            <View style={styles.weatherLeft}>
              <Ionicons
                name={
                  currentWeather.condition.includes("rain") ? "rainy" :
                  currentWeather.condition.includes("cloud") ? "cloudy" :
                  currentWeather.condition.includes("storm") ? "thunderstorm" :
                  "sunny"
                }
                size={40}
                color={isDark ? "#93C5FD" : "#3B82F6"}
              />
            </View>
            <View style={styles.weatherCenter}>
              <Text style={[styles.weatherCity, { color: colors.textPrimary }]}>
                📍 {isCitizen ? cityName : currentWeather.location.name}
              </Text>
              <Text style={[styles.weatherTemp, { color: colors.textPrimary }]}>
                {currentWeather.temperature}°C
              </Text>
              <Text style={[styles.weatherCondition, { color: colors.textSecondary }]}>
                {currentWeather.condition.charAt(0).toUpperCase() + currentWeather.condition.slice(1)}
              </Text>
            </View>
            <View style={styles.weatherRight}>
              <View style={styles.weatherStat}>
                <Ionicons name="water" size={12} color={colors.textMuted} />
                <Text style={[styles.weatherStatText, { color: colors.textMuted }]}>{currentWeather.humidity}%</Text>
              </View>
              <View style={styles.weatherStat}>
                <Ionicons name="speedometer" size={12} color={colors.textMuted} />
                <Text style={[styles.weatherStatText, { color: colors.textMuted }]}>{currentWeather.windSpeed}km/h</Text>
              </View>
              {currentWeather.precipitation !== undefined && (
                <View style={styles.weatherStat}>
                  <Ionicons name="rainy" size={12} color={colors.textMuted} />
                  <Text style={[styles.weatherStatText, { color: colors.textMuted }]}>{currentWeather.precipitation}mm</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {isCitizen ? (
          <View style={{ paddingHorizontal: Spacing.md, paddingBottom: Spacing.xl }}>
            {/* City Alerts Banner */}
            <View style={[styles.cityAlertBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.cityAlertIcon, { backgroundColor: "#EF444420" }]}>
                <Ionicons name="warning" size={22} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cityAlertTitle, { color: colors.textPrimary }]}>
                  {cityName} Safety Feed
                </Text>
                <Text style={[styles.cityAlertSub, { color: colors.textSecondary }]}>
                  Live community alerts for your area
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.reportNowBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push("/report" as any)}
              >
                <Ionicons name="add" size={14} color="#fff" />
                <Text style={styles.reportNowText}>Report</Text>
              </TouchableOpacity>
            </View>


            {/* City Signals from store */}
            {displaySignals.slice(0, 4).map((sig: any) => {
              const source = sig.source || "social_media";
              const srcInfo = sourceIcons[source] || { icon: "alert", color: colors.primary };
              const isCrit = sig.severity === "critical";
              return (
                <View
                  key={sig.id}
                  style={[styles.socialCard, { backgroundColor: colors.surface, borderColor: isCrit ? "#EF444440" : colors.border }]}
                >
                  <View style={styles.socialCardHeader}>
                    <View style={[styles.socialSourceDot, { backgroundColor: srcInfo.color + "20" }]}>
                      <Ionicons name={srcInfo.icon as any} size={14} color={srcInfo.color} />
                    </View>
                    <Text style={[styles.socialSourceLabel, { color: srcInfo.color }]}>{source.replace("_", " ").toUpperCase()}</Text>
                    {isCrit && (
                      <View style={styles.critBadge}>
                        <Text style={styles.critBadgeText}>ALERT</Text>
                      </View>
                    )}
                    <Text style={[styles.socialTime, { color: colors.textMuted }]}>{formatTimeAgo(sig.time || Date.now())}</Text>
                  </View>
                  <Text style={[styles.socialText, { color: colors.textPrimary }]}>
                    {sig.text || sig.content || ""}
                  </Text>
                </View>
              );
            })}

            {/* Community Reports */}
            <Text style={[styles.sectionTitle2, { color: colors.textPrimary }]}>Community Reports</Text>
            <View style={styles.statsRow}>
              {[
                { label: "Verifying", val: reportCounts.verifying, col: "#F59E0B" },
                { label: "Confirmed", val: reportCounts.corroborated, col: "#10B981" },
                { label: "Unverified", val: reportCounts.unverified, col: "#6B7280" },
              ].map((s) => (
                <View key={s.label} style={[styles.statPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.statPillVal, { color: s.col }]}>{s.val}</Text>
                  <Text style={[styles.statPillLabel, { color: colors.textMuted }]}>{s.label}</Text>
                </View>
              ))}
            </View>

            {/* Community report list */}
            {reports.length === 0 ? (
              <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: Spacing.lg }}>
                No community reports yet. Be the first to report!
              </Text>
            ) : (
              reports.slice(0, 5).map((report) => (
                <View
                  key={report.id}

                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: BorderRadius.lg,
                    padding: Spacing.md,
                    marginBottom: Spacing.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: Spacing.sm,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.textPrimary,
                        fontWeight: FontWeights.bold,
                        fontSize: FontSizes.md,
                        flex: 1,
                      }}
                    >
                      {report.category.toUpperCase()}
                    </Text>
                    <Text
                      style={{
                        color:
                          SeverityColors[
                            report.severity as keyof typeof SeverityColors
                          ],
                        fontSize: FontSizes.xs,
                        fontWeight: FontWeights.bold,
                      }}
                    >
                      {report.severity.toUpperCase()}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      gap: 6,
                      marginBottom: Spacing.sm,
                      flexWrap: "wrap",
                    }}
                  >
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: BorderRadius.round,
                        backgroundColor: colors.surfaceElevated,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontSize: FontSizes.xs,
                        }}
                      >
                        {report.status === "corroborated"
                          ? "Trusted"
                          : report.status === "partial"
                            ? "Partially confirmed"
                            : report.status === "verifying"
                              ? "Under review"
                              : "Unverified"}
                      </Text>
                    </View>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: BorderRadius.round,
                        backgroundColor: colors.surfaceElevated,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontSize: FontSizes.xs,
                        }}
                      >
                        {report.coordinates ? "Pinned" : "Text-only"}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      marginBottom: Spacing.sm,
                    }}
                  >
                    {report.description}
                  </Text>
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: FontSizes.xs,
                      marginBottom: Spacing.md,
                    }}
                  >
                    📍 {report.location}
                  </Text>

                  {/* Voting UI */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      paddingTop: Spacing.sm,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        opacity: 0.9,
                      }}
                    >
                      <Ionicons
                        name="thumbs-up-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontSize: FontSizes.xs,
                        }}
                      >
                        Auth ({report.votes?.upvotes || 0})
                      </Text>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        opacity: 0.9,
                      }}
                    >
                      <Ionicons
                        name="thumbs-down-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontSize: FontSizes.xs,
                        }}
                      >
                        Fake ({report.votes?.downvotes || 0})
                      </Text>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        opacity: 0.9,
                      }}
                    >
                      <Ionicons
                        name="help-circle-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontSize: FontSizes.xs,
                        }}
                      >
                        Unsure ({report.votes?.unsure || 0})
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : (
          <>
            {/* Citizen Verification Panel for Operator */}
            <View
              style={[
                styles.verificationPanel,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.verificationHeader}>
                <View>
                  <Text
                    style={[styles.panelTitle, { color: colors.textPrimary }]}
                  >
                    Citizen Verification
                  </Text>
                  <Text
                    style={[
                      styles.panelSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Report corroboration is now visible in real time
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.panelAction,
                    { backgroundColor: colors.primary },
                  ]}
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
                        style={[
                          styles.reportRow,
                          { borderColor: colors.border },
                        ]}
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
                          style={[
                            styles.reportConfidence,
                            { color: badgeColor },
                          ]}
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
                      No citizen reports yet. Submit one to see corroboration
                      here.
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

            {/* Live Mock Streamer Card */}
            <View style={[styles.streamerPanel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.streamerHeader}>
                <Ionicons name="radio" size={24} color={isStreaming ? "#EF4444" : colors.primary} />
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <Text style={[styles.streamerTitle, { color: colors.textPrimary }]}>
                    Live Simulation Streamer
                  </Text>
                  <Text style={[styles.streamerSubtitle, { color: colors.textSecondary }]}>
                    Unified Twin-Cities Ingestion Pipeline (3 Valid, 2 Fake Cases)
                  </Text>
                </View>
                {isStreaming && (
                  <View style={[styles.liveIndicator, { backgroundColor: colors.dangerGlow }]}>
                    <View style={[styles.liveDot, { backgroundColor: "#EF4444" }]} />
                    <Text style={[styles.liveText, { color: "#EF4444" }]}>STREAMING</Text>
                  </View>
                )}
              </View>

              <View style={styles.streamerProgressRow}>
                <Text style={{ color: colors.textSecondary, fontSize: FontSizes.sm }}>
                  Progress: {streamProgress} / 6 signals
                </Text>
                <View style={styles.progressBarBg}>
                  <View 
                    style={[
                      styles.progressBarFill, 
                      { 
                        backgroundColor: colors.primary, 
                        width: `${(streamProgress / 6) * 100}%` 
                      }
                    ]} 
                  />
                </View>
              </View>

              {/* Console Logs Terminal */}
              <View style={styles.terminalBox}>
                <ScrollView 
                  ref={(ref) => {
                    if (ref) {
                      setTimeout(() => ref.scrollToEnd({ animated: true }), 100);
                    }
                  }}
                  style={{ maxHeight: 120 }}
                  nestedScrollEnabled
                >
                  {streamLogs.length === 0 ? (
                    <Text style={styles.terminalTextMuted}>
                      Console ready. Click "Start Stream" to begin...
                    </Text>
                  ) : (
                    streamLogs.map((log, index) => (
                      <Text key={index} style={styles.terminalText}>
                        {log}
                      </Text>
                    ))
                  )}
                </ScrollView>
              </View>

              {/* Controls */}
              <View style={styles.streamerControls}>
                {!isStreaming ? (
                  <TouchableOpacity
                    style={[styles.streamerBtn, { backgroundColor: colors.primary }]}
                    onPress={startStreaming}
                  >
                    <Ionicons name="play" size={16} color="#fff" />
                    <Text style={styles.streamerBtnText}>
                      {streamProgress > 0 ? "Resume Stream" : "Start Stream"}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.streamerBtn, { backgroundColor: "#F59E0B" }]}
                    onPress={stopStreaming}
                  >
                    <Ionicons name="pause" size={16} color="#fff" />
                    <Text style={styles.streamerBtnText}>Pause Stream</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.streamerBtnMuted, { borderColor: colors.border }]}
                  onPress={resetStream}
                >
                  <Ionicons name="refresh" size={16} color={colors.textSecondary} />
                  <Text style={[styles.streamerBtnMutedText, { color: colors.textSecondary }]}>Reset</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Signal Sources */}
            <View
              style={[
                styles.sourcesBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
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
                    style={[
                      styles.pipelineTitle,
                      { color: colors.textPrimary },
                    ]}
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

                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: FontSizes.xs,
                    marginTop: Spacing.sm,
                  }}
                >
                  Report voting is system-only. Citizens can view status, but
                  cannot mark reports themselves.
                </Text>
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
                <Text
                  style={[styles.sectionTitle, { color: colors.textPrimary }]}
                >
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
                    onPress={() =>
                      router.push(`/crisis/${normalized.id}` as any)
                    }
                  />
                );
              })}
            </View>

            {/* Filtered Fake Cases (Misinformation Blocked) */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                    Filtered Fake Cases
                  </Text>
                  <View style={styles.fakeCountBadge}>
                    <Text style={{ color: "#FFF", fontSize: 10, fontWeight: FontWeights.bold }}>
                      {fakeCrises.length} Blocked
                    </Text>
                  </View>
                </View>
              </View>
              
              {fakeCrises.length === 0 ? (
                <View style={[styles.emptyFakeState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Ionicons name="shield-checkmark-outline" size={24} color="#10B981" />
                  <Text style={[styles.emptyFakeText, { color: colors.textSecondary }]}>
                    No active misinformation or fake rumors detected.
                  </Text>
                </View>
              ) : (
                fakeCrises.map((crisis) => (
                  <View
                    key={crisis.id}
                    style={[
                      styles.fakeCrisisCard,
                      {
                        backgroundColor: isDark ? "#1E1B1B" : "#FEF2F2",
                        borderColor: "#EF4444",
                      },
                    ]}
                  >
                    <View style={styles.fakeCrisisHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.fakeCrisisTitle, { color: colors.textPrimary }]}>
                          {crisis.title}
                        </Text>
                        <Text style={[styles.fakeCrisisLocation, { color: colors.textSecondary }]}>
                          📍 {typeof crisis.location === "object" ? crisis.location.name : crisis.location}
                        </Text>
                      </View>
                      <View style={styles.fakeBadge}>
                        <Text style={styles.fakeBadgeText}>BLOCKED</Text>
                      </View>
                    </View>

                    <View style={styles.fakeRationaleBox}>
                      <Text style={[styles.fakeRationaleTitle, { color: "#EF4444" }]}>
                        🚨 Crisis Detector Rationale:
                      </Text>
                      <Text style={[styles.fakeRationaleText, { color: colors.textPrimary }]}>
                        {crisis.explanation || crisis.fakeRationale}
                      </Text>
                    </View>

                    <Text style={[styles.fakeConfidenceText, { color: colors.textMuted }]}>
                      Confidence score: {Math.round((crisis.confidence || 0) * 100)}% (Low relevance / high noise)
                    </Text>
                  </View>
                ))
              )}
            </View>

            {/* Live Signal Feed */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionTitle, { color: colors.textPrimary }]}
                >
                  Live Signal Feed
                </Text>
                <View style={styles.signalBadge}>
                  <View
                    style={[styles.signalDot, { backgroundColor: "#10B981" }]}
                  />
                  <Text
                    style={[
                      styles.signalCount,
                      { color: colors.textSecondary },
                    ]}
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
                <Text
                  style={[styles.sectionTitle, { color: colors.textPrimary }]}
                >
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
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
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
                        style={[
                          styles.agentName,
                          { color: colors.textPrimary },
                        ]}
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

            {/* Live AI Agent Traces Panel */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Live Agent Execution Traces
                </Text>
                <View style={[styles.liveIndicator, { backgroundColor: colors.primaryGlow }]}>
                  <Text style={[styles.liveText, { color: colors.primary }]}>DETAILED LOGS</Text>
                </View>
              </View>

              {traces.length === 0 ? (
                <View style={[styles.emptyTraceState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Ionicons name="code-working-outline" size={24} color={colors.textMuted} />
                  <Text style={[styles.emptyTraceText, { color: colors.textSecondary }]}>
                    No trace data available yet. Start the simulation stream to watch agent workflows execute step-by-step.
                  </Text>
                </View>
              ) : (
                <View style={styles.tracesContainer}>
                  {traces.map((trace) => {
                    const agent = AgentInfo[trace.agentName];
                    const isExpanded = expandedAgent === trace.id;
                    const duration = trace.duration || trace.totalDurationMs || 0;
                    const tokens = trace.tokensUsed || trace.totalTokensUsed || 0;

                    return (
                      <View
                        key={trace.id}
                        style={[
                          styles.traceAgentCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: isExpanded ? colors.primary : colors.border,
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.traceAgentHeader}
                          onPress={() => setExpandedAgent(isExpanded ? null : trace.id)}
                          activeOpacity={0.7}
                        >
                          <View style={[styles.traceAgentIconBg, { backgroundColor: (agent?.color || colors.primary) + "20" }]}>
                            <Ionicons
                              name={(agent?.icon || "cog-outline") as any}
                              size={20}
                              color={agent?.color || colors.primary}
                            />
                          </View>
                          <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                            <Text style={[styles.traceAgentTitle, { color: colors.textPrimary }]}>
                              {agent?.label || trace.agentName.toUpperCase()}
                            </Text>
                            <Text style={{ color: colors.textMuted, fontSize: FontSizes.xs, marginTop: 2 }}>
                              Status: {trace.status.toUpperCase()} • {duration}ms • {tokens} tokens
                            </Text>
                          </View>
                          <Ionicons
                            name={isExpanded ? "chevron-up" : "chevron-down"}
                            size={18}
                            color={colors.textSecondary}
                          />
                        </TouchableOpacity>

                        {isExpanded && (
                          <View style={styles.traceStepsList}>
                            {trace.steps.map((step, idx) => (
                              <View key={idx} style={styles.traceStepItem}>
                                <View style={styles.traceStepLeft}>
                                  <View style={[styles.traceStepBadge, { backgroundColor: (agent?.color || colors.primary) }]}>
                                    <Text style={{ color: "#FFF", fontSize: 9, fontWeight: FontWeights.bold }}>
                                      {idx + 1}
                                    </Text>
                                  </View>
                                  {idx < trace.steps.length - 1 && (
                                    <View style={[styles.traceStepLine, { backgroundColor: colors.border }]} />
                                  )}
                                </View>
                                <View style={styles.traceStepRight}>
                                  <View style={styles.traceStepHeaderRow}>
                                    <Text style={[styles.traceStepActionText, { color: agent?.color || colors.primary }]}>
                                      {step.action.toUpperCase()}
                                    </Text>
                                    <Text style={{ color: colors.textMuted, fontSize: FontSizes.xs }}>
                                      {step.durationMs}ms
                                    </Text>
                                  </View>
                                  <Text style={[styles.traceStepTitleText, { color: colors.textPrimary }]}>
                                    {step.title || step.input.substring(0, 60)}
                                  </Text>
                                  
                                  {step.reasoning ? (
                                    <Text style={{ color: colors.textSecondary, fontSize: FontSizes.xs, marginVertical: 4, fontStyle: 'italic' }}>
                                      💡 {step.reasoning}
                                    </Text>
                                  ) : null}

                                  <View style={[styles.traceStepIO, { backgroundColor: colors.surfaceElevated }]}>
                                    <Text style={{ color: colors.textSecondary, fontSize: 11, fontFamily: 'monospace' }}>
                                      IN: {step.input}
                                    </Text>
                                    <Text style={{ color: colors.textPrimary, fontSize: 11, fontFamily: 'monospace', marginTop: 4 }}>
                                      OUT: {step.output}
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </>
        )}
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
        styles.statCard,
        { backgroundColor: colors.surfaceElevated, borderColor: color + "40" },
      ]}
    >
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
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
  verificationStat: {
    flexBasis: "48%",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 2,
  },
  verificationStatValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  verificationStatLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  recentReportsList: {
    gap: Spacing.xs,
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
  communityStatChip: {
    minWidth: 72,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: "center",
  },
  communityStatValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  communityStatLabel: {
    fontSize: FontSizes.xs,
    marginTop: 2,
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

  // ─── Weather Widget ────────────────────────────────────────────────────────
  weatherWidget: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    gap: Spacing.md,
  },
  weatherLeft: { width: 52, alignItems: "center" },
  weatherCenter: { flex: 1 },
  weatherCity: { fontSize: FontSizes.xs, fontWeight: FontWeights.medium, marginBottom: 2 },
  weatherTemp: { fontSize: 28, fontWeight: FontWeights.heavy, lineHeight: 32 },
  weatherCondition: { fontSize: FontSizes.sm, marginTop: 2 },
  weatherRight: { gap: 4, alignItems: "flex-end" },
  weatherStat: { flexDirection: "row", alignItems: "center", gap: 3 },
  weatherStatText: { fontSize: FontSizes.xs },

  // ─── City Alert Banner ────────────────────────────────────────────────────
  cityAlertBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  cityAlertIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  cityAlertTitle: { fontSize: FontSizes.md, fontWeight: FontWeights.bold },
  cityAlertSub: { fontSize: FontSizes.xs, marginTop: 2 },
  reportNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
  },
  reportNowText: { fontSize: FontSizes.xs, fontWeight: FontWeights.bold, color: "#fff" },

  // ─── Social Card ──────────────────────────────────────────────────────────
  socialCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.xs,
  },
  socialCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  socialSourceDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  socialSourceLabel: { fontSize: 10, fontWeight: FontWeights.bold, letterSpacing: 0.5 },
  critBadge: {
    backgroundColor: "#EF444420",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  critBadgeText: { fontSize: 9, fontWeight: FontWeights.bold, color: "#EF4444", letterSpacing: 0.5 },
  socialTime: { fontSize: FontSizes.xs, marginLeft: "auto" },
  socialText: { fontSize: FontSizes.sm, lineHeight: 20 },

  // ─── Section title 2 ──────────────────────────────────────────────────────
  sectionTitle2: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },

  // ─── Stats Row ────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statPill: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 4,
  },
  statPillVal: { fontSize: FontSizes.xl, fontWeight: FontWeights.heavy },
  statPillLabel: { fontSize: FontSizes.xs },

  // ─── Live Mock Streamer & AI Trace Styles ──────────────────────────────────
  streamerPanel: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  streamerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  streamerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  streamerSubtitle: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  streamerProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  terminalBox: {
    backgroundColor: "#1E1E1E",
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "#333333",
  },
  terminalText: {
    color: "#4AF626",
    fontFamily: "monospace",
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 4,
  },
  terminalTextMuted: {
    color: "#888888",
    fontFamily: "monospace",
    fontSize: 11,
    lineHeight: 16,
  },
  streamerControls: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  streamerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
  },
  streamerBtnText: {
    color: "#FFFFFF",
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  streamerBtnMuted: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  streamerBtnMutedText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  fakeCountBadge: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
  },
  emptyFakeState: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  emptyFakeText: {
    flex: 1,
    fontSize: FontSizes.sm,
  },
  fakeCrisisCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  fakeCrisisHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  fakeCrisisTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  fakeCrisisLocation: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  fakeBadge: {
    backgroundColor: "#EF444420",
    borderWidth: 1,
    borderColor: "#EF4444",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.round,
  },
  fakeBadgeText: {
    color: "#EF4444",
    fontSize: 10,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  fakeRationaleBox: {
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    borderLeftWidth: 3,
    borderLeftColor: "#EF4444",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: 4,
    gap: 4,
  },
  fakeRationaleTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  fakeRationaleText: {
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
  fakeConfidenceText: {
    fontSize: FontSizes.xs,
    fontStyle: "italic",
    marginTop: 2,
  },
  emptyTraceState: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  emptyTraceText: {
    flex: 1,
    fontSize: FontSizes.sm,
  },
  tracesContainer: {
    gap: Spacing.md,
  },
  traceAgentCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  traceAgentHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
  },
  traceAgentIconBg: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  traceAgentTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  traceStepsList: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  traceStepItem: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  traceStepLeft: {
    alignItems: "center",
    width: 16,
  },
  traceStepBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  traceStepLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  traceStepRight: {
    flex: 1,
    gap: 4,
  },
  traceStepHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  traceStepActionText: {
    fontSize: 10,
    fontWeight: FontWeights.heavy,
    letterSpacing: 0.5,
  },
  traceStepTitleText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  traceStepIO: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: 4,
  },
});

