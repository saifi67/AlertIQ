/**
 * AlertIQ CIRO — Operator Simulation Screen
 * Pre-built scenario simulation using real Weather + Maps APIs.
 * NO Gemini required — uses static curated datasets + real-time API enrichment.
 */

import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { SIMULATION_SCENARIOS, type SimulationScenario } from "@/data/simulationData";
import { orchestrator } from "@/services/agents/AgentOrchestrator";
import { fetchGeocoding } from "@/services/api/googleMapsApi";
import { getWeatherData } from "@/services/api/weatherApi";
import { useAuthStore } from "@/store/authStore";
import { useReportStore, ReportTicket } from "@/store/reportStore";
import { useSignalStore } from "@/store/signalStore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type SimPhase =
  | "idle"
  | "fetching_weather"
  | "geocoding"
  | "injecting"
  | "pipeline"
  | "done";

interface SimLog {
  id: string;
  time: string;
  icon: string;
  color: string;
  message: string;
  detail?: string;
}

function formatTime(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function SimulationRunScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isOperator = profile?.role === "operator";

  const [selectedScenario, setSelectedScenario] =
    useState<SimulationScenario | null>(null);
  const [phase, setPhase] = useState<SimPhase>("idle");
  const [logs, setLogs] = useState<SimLog[]>([]);
  const [weatherSummary, setWeatherSummary] = useState<string>("");
  const [injectedCount, setInjectedCount] = useState(0);
  const [mockedPins, setMockedPins] = useState<
    Array<{ id: string; lat: number; lon: number; label: string; color: string }>
  >([]);

  const scrollRef = useRef<ScrollView>(null);
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    if (phase !== "idle" && phase !== "done") loop.start();
    else loop.stop();
    return () => loop.stop();
  }, [phase]);

  const addLog = (log: Omit<SimLog, "id" | "time">) => {
    setLogs((prev) => [
      ...prev,
      { ...log, id: `log-${Date.now()}-${Math.random()}`, time: formatTime() },
    ]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const runSimulation = async (scenario: SimulationScenario) => {
    setPhase("fetching_weather");
    setLogs([]);
    setInjectedCount(0);
    setMockedPins([]);

    addLog({
      icon: "play-circle",
      color: colors.primary,
      message: `Starting simulation: ${scenario.name}`,
      detail: `${scenario.posts.length} posts + ${scenario.emergencyCalls.length} emergency calls`,
    });

    // ── Step 1: Fetch real weather ──────────────────────────────────
    addLog({
      icon: "cloud",
      color: "#06B6D4",
      message: "Fetching real-time weather from OpenWeatherMap API...",
      detail: `Location: ${scenario.posts[0].location.name}`,
    });

    const centerPost = scenario.posts[0];
    let weatherSignal = "";
    try {
      const weather = await getWeatherData("normal", {
        latitude: centerPost.location.latitude,
        longitude: centerPost.location.longitude,
        name: centerPost.location.name,
      });

      if (weather) {
        weatherSignal = `${weather.temperature}°C, ${weather.condition}, Wind: ${weather.windSpeed}km/h, Humidity: ${weather.humidity}%`;
        setWeatherSummary(weatherSignal);
        addLog({
          icon: "checkmark-circle",
          color: "#10B981",
          message: "✓ Weather data fetched successfully",
          detail: weatherSignal,
        });
      } else {
        addLog({
          icon: "warning",
          color: "#F59E0B",
          message: "Weather API unavailable — using scenario conditions",
        });
      }
    } catch (e) {
      addLog({
        icon: "warning",
        color: "#F59E0B",
        message: "Weather API error — using scenario defaults",
      });
    }

    // ── Step 2: Geocode locations ───────────────────────────────────
    setPhase("geocoding");
    addLog({
      icon: "map",
      color: "#8B5CF6",
      message: "Geocoding incident locations via Google Maps API...",
    });

    const geocodedPins: typeof mockedPins = [];
    for (const post of scenario.posts.slice(0, 5)) {
      try {
        const geo = await fetchGeocoding(post.location.name);
        if (geo) {
          geocodedPins.push({
            id: post.id,
            lat: geo.latitude,
            lon: geo.longitude,
            label: post.location.name,
            color: post.groundTruth === "valid" ? "#EF4444" : "#6B7280",
          });
          addLog({
            icon: "location",
            color: post.groundTruth === "valid" ? "#EF4444" : "#6B7280",
            message: `📍 ${post.groundTruth === "valid" ? "Real" : "Noise"} signal geocoded`,
            detail: `${post.location.name} → (${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)})`,
          });
        }
      } catch (e) {
        // Use embedded coordinates as fallback
        geocodedPins.push({
          id: post.id,
          lat: post.location.latitude,
          lon: post.location.longitude,
          label: post.location.name,
          color: post.groundTruth === "valid" ? "#EF4444" : "#6B7280",
        });
      }
      await new Promise((r) => setTimeout(r, 300));
    }

    setMockedPins(geocodedPins);

    // ── Step 3: Inject signals into stores ─────────────────────────
    setPhase("injecting");
    addLog({
      icon: "server",
      color: colors.primary,
      message: "Injecting signals into the signal store...",
    });

    // Convert posts to RawSignals and inject
    const rawSignals = [
      ...scenario.posts.map((post) => ({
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
      })),
      // Add weather as a signal
      ...(weatherSignal
        ? [
            {
              id: `weather-${Date.now()}`,
              source: "weather" as any,
              content: `Real-time weather at ${centerPost.location.name}: ${weatherSignal}`,
              timestamp: new Date().toISOString(),
              metadata: { isMocked: false },
              location: {
                latitude: centerPost.location.latitude,
                longitude: centerPost.location.longitude,
                name: centerPost.location.name,
              },
            },
          ]
        : []),
    ];

    // Inject emergency calls as reports
    for (const call of scenario.emergencyCalls) {
      const ticket: ReportTicket = {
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
      useReportStore.getState().addReport(ticket);

      addLog({
        icon: "medkit",
        color: "#EF4444",
        message: `🚨 Emergency ticket: ${call.callSign}`,
        detail: `${call.unit} → ${call.location.name} (ETA: ${call.eta}min)`,
      });
    }

    setInjectedCount(rawSignals.length);

    addLog({
      icon: "checkmark-circle",
      color: "#10B981",
      message: `✓ ${rawSignals.length} signals ready for pipeline`,
      detail: `Valid: ${scenario.posts.filter((p) => p.groundTruth === "valid").length} | Noise: ${scenario.posts.filter((p) => p.groundTruth === "fake").length}`,
    });

    // ── Step 4: Run agent pipeline ─────────────────────────────────
    setPhase("pipeline");
    addLog({
      icon: "hardware-chip",
      color: colors.primary,
      message: "🤖 Starting CIRO Multi-Agent Pipeline...",
      detail: "Signal Ingestion → Crisis Detection → Action Planning → Simulation",
    });

    await new Promise((r) => setTimeout(r, 500));

    try {
      await orchestrator.runFullPipeline(rawSignals);
      addLog({
        icon: "checkmark-done-circle",
        color: "#10B981",
        message: "✓ Pipeline completed successfully",
        detail: "All agents executed. Crisis events detected and action plans generated.",
      });
    } catch (e: any) {
      addLog({
        icon: "close-circle",
        color: "#EF4444",
        message: "Pipeline error — partial results available",
        detail: e?.message || "Unknown error",
      });
    }

    setPhase("done");
    addLog({
      icon: "flag",
      color: "#10B981",
      message: "✅ Simulation complete! Check Crisis Map for results.",
    });
  };

  // ─── Scenario Selection ───────────────────────────────────────────────────
  if (phase === "idle" && !selectedScenario) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top", "left", "right"]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              Crisis Simulation
            </Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
              Real APIs • Pre-built Scenarios
            </Text>
          </View>
          <View style={[styles.operatorBadge, { backgroundColor: "#10B98118", borderColor: "#10B98140" }]}>
            <Ionicons name="shield-checkmark" size={12} color="#10B981" />
            <Text style={styles.operatorBadgeText}>OPERATOR</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Select a pre-built scenario. The system will fetch real weather data, geocode locations via Google Maps, then run the full CIRO multi-agent pipeline.
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            CHOOSE SCENARIO
          </Text>

          {SIMULATION_SCENARIOS.map((scenario) => (
            <TouchableOpacity
              key={scenario.id}
              style={[
                styles.scenarioCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: scenario.color + "40",
                },
              ]}
              onPress={() => {
                setSelectedScenario(scenario);
                runSimulation(scenario);
              }}
            >
              <View
                style={[
                  styles.scenarioIconWrap,
                  { backgroundColor: scenario.color + "20" },
                ]}
              >
                <Ionicons
                  name={scenario.icon as any}
                  size={32}
                  color={scenario.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scenarioName, { color: colors.textPrimary }]}>
                  {scenario.name}
                </Text>
                <Text style={[styles.scenarioDesc, { color: colors.textSecondary }]}>
                  {scenario.description}
                </Text>
                <View style={styles.scenarioMeta}>
                  <View style={[styles.metaBadge, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons name="chatbubbles" size={10} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {scenario.posts.length} signals
                    </Text>
                  </View>
                  <View style={[styles.metaBadge, { backgroundColor: "#EF444418" }]}>
                    <Ionicons name="medkit" size={10} color="#EF4444" />
                    <Text style={[styles.metaText, { color: "#EF4444" }]}>
                      {scenario.emergencyCalls.length} dispatch
                    </Text>
                  </View>
                  <View style={[styles.metaBadge, { backgroundColor: "#6B728018" }]}>
                    <Ionicons name="warning" size={10} color="#6B7280" />
                    <Text style={[styles.metaText, { color: "#6B7280" }]}>
                      {scenario.posts.filter((p) => p.groundTruth === "fake").length} noise signals
                    </Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── Running / Done Screen ────────────────────────────────────────────────
  const phaseLabel: Record<SimPhase, string> = {
    idle: "Ready",
    fetching_weather: "Fetching Weather...",
    geocoding: "Geocoding Locations...",
    injecting: "Injecting Signals...",
    pipeline: "Running Agent Pipeline...",
    done: "Simulation Complete",
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => {
            setSelectedScenario(null);
            setPhase("idle");
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {selectedScenario?.name || "Simulation"}
          </Text>
          <View style={styles.phaseRow}>
            {phase !== "done" && (
              <ActivityIndicator size={12} color={colors.primary} style={{ marginRight: 4 }} />
            )}
            <Text style={[styles.headerSub, { color: phase === "done" ? "#10B981" : colors.primary }]}>
              {phaseLabel[phase]}
            </Text>
          </View>
        </View>
        {phase === "done" && (
          <TouchableOpacity
            style={[styles.mapBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/(tabs)/map" as any)}
          >
            <Ionicons name="map" size={14} color="#fff" />
            <Text style={styles.mapBtnText}>View Map</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stats Row */}
      <View style={[styles.statsBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: colors.primary }]}>{injectedCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Signals</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: "#10B981" }]}>{mockedPins.filter((p) => p.color === "#EF4444").length}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Valid</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: "#6B7280" }]}>{mockedPins.filter((p) => p.color === "#6B7280").length}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Noise</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: "#EF4444" }]}>{selectedScenario?.emergencyCalls.length || 0}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Dispatch</Text>
        </View>
      </View>

      {/* Log Feed */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: Spacing.md, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
      >
        {logs.map((log) => (
          <View key={log.id} style={styles.logRow}>
            <View style={[styles.logIconWrap, { backgroundColor: log.color + "20" }]}>
              <Ionicons name={log.icon as any} size={14} color={log.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.logTop}>
                <Text style={[styles.logMsg, { color: colors.textPrimary }]}>
                  {log.message}
                </Text>
                <Text style={[styles.logTime, { color: colors.textMuted }]}>
                  {log.time}
                </Text>
              </View>
              {log.detail && (
                <Text style={[styles.logDetail, { color: colors.textSecondary }]}>
                  {log.detail}
                </Text>
              )}
            </View>
          </View>
        ))}

        {phase !== "idle" && phase !== "done" && (
          <View style={styles.typingRow}>
            <ActivityIndicator size={12} color={colors.primary} />
            <Text style={[styles.typingText, { color: colors.textMuted }]}>
              Processing...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Done CTA */}
      {phase === "done" && (
        <View style={[styles.doneBanner, { backgroundColor: "#10B98115", borderTopColor: "#10B98140" }]}>
          <Ionicons name="checkmark-done-circle" size={20} color="#10B981" />
          <Text style={[styles.doneText, { color: "#10B981" }]}>
            All agents completed. {injectedCount} signals processed.
          </Text>
          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/(tabs)/map" as any)}
          >
            <Text style={styles.doneBtnText}>Crisis Map →</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: FontSizes.lg, fontWeight: FontWeights.bold },
  headerSub: { fontSize: FontSizes.xs, marginTop: 2 },
  phaseRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  operatorBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  operatorBadgeText: {
    fontSize: 9,
    fontWeight: FontWeights.bold,
    color: "#10B981",
    letterSpacing: 1,
  },
  mapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
  },
  mapBtnText: { fontSize: FontSizes.xs, fontWeight: FontWeights.bold, color: "#fff" },

  // Stats bar
  statsBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  statItem: { flex: 1, alignItems: "center" },
  statVal: { fontSize: FontSizes.lg, fontWeight: FontWeights.heavy },
  statLabel: { fontSize: 10, marginTop: 1 },
  statDivider: { width: 1, height: 30 },

  // Scenario selection
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  infoText: { flex: 1, fontSize: FontSizes.sm, lineHeight: 20 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: FontWeights.bold,
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  scenarioCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  scenarioIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  scenarioName: { fontSize: FontSizes.md, fontWeight: FontWeights.bold },
  scenarioDesc: { fontSize: FontSizes.sm, marginTop: 2, lineHeight: 18 },
  scenarioMeta: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
  },
  metaText: { fontSize: 10, fontWeight: FontWeights.medium },

  // Log feed
  logRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  logIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  logTop: { flexDirection: "row", justifyContent: "space-between", flex: 1 },
  logMsg: { fontSize: FontSizes.sm, fontWeight: FontWeights.medium, flex: 1 },
  logTime: { fontSize: FontSizes.xs, marginLeft: 4 },
  logDetail: { fontSize: FontSizes.xs, lineHeight: 16, marginTop: 2 },
  typingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: Spacing.sm },
  typingText: { fontSize: FontSizes.xs },

  // Done banner
  doneBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  doneText: { flex: 1, fontSize: FontSizes.sm, fontWeight: FontWeights.medium },
  doneBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
  },
  doneBtnText: { fontSize: FontSizes.xs, fontWeight: FontWeights.bold, color: "#fff" },
});
