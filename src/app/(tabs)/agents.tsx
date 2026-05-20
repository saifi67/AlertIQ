/**
 * Agents Monitor Screen — AI Agent Pipeline Visualization
 * Shows the multi-agent workflow, status, and reasoning traces
 */

import { AgentInfo, type AgentName } from "@/constants/crisisTypes";
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Mock Agent Pipeline Data ─────────────────────────────────────
const PIPELINE_STEPS = [
  {
    agent: "signal_ingestion" as AgentName,
    status: "completed" as const,
    duration: "1.2s",
    inputCount: 6,
    outputCount: 6,
    summary:
      "Processed 6 raw signals from 4 sources. Normalized Urdu/Roman Urdu text.",
  },
  {
    agent: "crisis_detection" as AgentName,
    status: "completed" as const,
    duration: "2.8s",
    inputCount: 6,
    outputCount: 3,
    summary:
      "Detected 3 crisis events. Correlated flood signals with weather + traffic data.",
  },
  {
    agent: "action_planning" as AgentName,
    status: "completed" as const,
    duration: "1.9s",
    inputCount: 3,
    outputCount: 12,
    summary:
      "Generated 12 coordinated actions: 4 rerouting, 3 dispatch, 3 alerts, 2 resource.",
  },
  {
    agent: "simulation" as AgentName,
    status: "running" as const,
    duration: "3.1s...",
    inputCount: 12,
    outputCount: 0,
    summary:
      "Simulating traffic rerouting on 4 routes. Dispatching Rescue 1122 units...",
  },
];

const MOCK_TRACES = [
  {
    id: "t1",
    agent: "signal_ingestion" as AgentName,
    timestamp: Date.now() - 10000,
    steps: [
      {
        title: "Received raw signals",
        detail: "6 signals from social_media, weather, traffic, user_report",
        status: "info" as const,
      },
      {
        title: "Language detection",
        detail: "Detected 2 Urdu/Roman Urdu signals, 4 English signals",
        status: "info" as const,
      },
      {
        title: "Normalization",
        detail: 'Translated "pani bhar gaya" → "flooding/water accumulation"',
        status: "success" as const,
      },
      {
        title: "Entity extraction",
        detail:
          "Locations: G-10, IJP Road, Blue Area. Types: flood, accident, blockage",
        status: "success" as const,
      },
      {
        title: "Classification complete",
        detail: "All 6 signals classified with confidence > 0.75",
        status: "success" as const,
      },
    ],
  },
  {
    id: "t2",
    agent: "crisis_detection" as AgentName,
    timestamp: Date.now() - 7000,
    steps: [
      {
        title: "Signal clustering",
        detail: "Grouped 4 signals into G-10 flooding cluster",
        status: "info" as const,
      },
      {
        title: "Cross-source correlation",
        detail:
          "Weather alert + social posts + traffic spike → HIGH correlation",
        status: "warning" as const,
      },
      {
        title: "Severity assessment",
        detail:
          "G-10 flooding: CRITICAL (rain 87mm + road closure + vehicles stranded)",
        status: "danger" as const,
      },
      {
        title: "Confidence score",
        detail: "92% confidence based on 4 corroborating sources",
        status: "success" as const,
      },
    ],
  },
  {
    id: "t3",
    agent: "action_planning" as AgentName,
    timestamp: Date.now() - 4000,
    steps: [
      {
        title: "Priority assessment",
        detail: "G-10 flooding → Priority 1 (life safety)",
        status: "danger" as const,
      },
      {
        title: "Route planning",
        detail: "Computed 3 alternate routes avoiding flooded G-10 area",
        status: "info" as const,
      },
      {
        title: "Dispatch allocation",
        detail: "Assigned Rescue 1122 Unit 7 + Unit 12, Ambulance 3",
        status: "success" as const,
      },
      {
        title: "Alert generation",
        detail:
          "Drafted public alert in English + Urdu for 15,000 users in affected area",
        status: "success" as const,
      },
    ],
  },
];

const statusColors: Record<string, string> = {
  completed: "#10B981",
  running: "#3B82F6",
  pending: "#6B7280",
  error: "#EF4444",
};

const traceStatusColors: Record<string, string> = {
  info: "#06B6D4",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
};

export default function AgentsScreen() {
  const { colors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const router = useRouter();
  const [expandedTrace, setExpandedTrace] = useState<string | null>("t2");
  const [activeTab, setActiveTab] = useState<"pipeline" | "traces">("pipeline");

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Agent Monitor
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            Multi-Agent Reasoning Pipeline
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.workflowButton,
            { backgroundColor: colors.primaryGlow },
          ]}
          onPress={() => router.push("/agent/workflow" as any)}
        >
          <Ionicons name="git-network" size={18} color={colors.primary} />
          <Text style={[styles.workflowButtonText, { color: colors.primary }]}>
            Full View
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Switcher */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "pipeline" && { backgroundColor: colors.primaryGlow },
          ]}
          onPress={() => setActiveTab("pipeline")}
        >
          <Text
            style={[
              styles.tabText,
              {
                color:
                  activeTab === "pipeline"
                    ? colors.primary
                    : colors.textSecondary,
              },
            ]}
          >
            Pipeline
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "traces" && { backgroundColor: colors.primaryGlow },
          ]}
          onPress={() => setActiveTab("traces")}
        >
          <Text
            style={[
              styles.tabText,
              {
                color:
                  activeTab === "traces"
                    ? colors.primary
                    : colors.textSecondary,
              },
            ]}
          >
            Traces
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "pipeline" ? (
          <>
            {/* Pipeline Visualization */}
            <View style={styles.pipeline}>
              {PIPELINE_STEPS.map((step, index) => {
                const agent = AgentInfo[step.agent];
                const color = statusColors[step.status];
                return (
                  <View key={step.agent}>
                    <TouchableOpacity
                      style={[
                        styles.pipelineStep,
                        {
                          backgroundColor: colors.surface,
                          borderColor:
                            step.status === "running"
                              ? colors.primary
                              : colors.border,
                          borderWidth: step.status === "running" ? 1.5 : 1,
                        },
                      ]}
                      onPress={() => router.push("/agent/trace" as any)}
                    >
                      <View style={styles.pipelineStepHeader}>
                        <View
                          style={[
                            styles.pipelineIcon,
                            { backgroundColor: agent.color + "20" },
                          ]}
                        >
                          <Ionicons
                            name={agent.icon as any}
                            size={22}
                            color={agent.color}
                          />
                        </View>
                        <View style={styles.pipelineInfo}>
                          <Text
                            style={[
                              styles.pipelineName,
                              { color: colors.textPrimary },
                            ]}
                          >
                            {agent.label}
                          </Text>
                          <View style={styles.pipelineMetaRow}>
                            <View
                              style={[
                                styles.statusPill,
                                { backgroundColor: color + "20" },
                              ]}
                            >
                              <View
                                style={[
                                  styles.statusDot,
                                  { backgroundColor: color },
                                ]}
                              />
                              <Text style={[styles.statusText, { color }]}>
                                {step.status.toUpperCase()}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.duration,
                                { color: colors.textMuted },
                              ]}
                            >
                              ⏱ {step.duration}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.pipelineIO}>
                          <Text
                            style={[styles.ioText, { color: colors.textMuted }]}
                          >
                            {step.inputCount}→{step.outputCount}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.pipelineSummary,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {step.summary}
                      </Text>
                    </TouchableOpacity>
                    {index < PIPELINE_STEPS.length - 1 && (
                      <View style={styles.connector}>
                        <View
                          style={[
                            styles.connectorLine,
                            { backgroundColor: color },
                          ]}
                        />
                        <Ionicons name="arrow-down" size={16} color={color} />
                        <View
                          style={[
                            styles.connectorLine,
                            {
                              backgroundColor:
                                statusColors[PIPELINE_STEPS[index + 1].status],
                            },
                          ]}
                        />
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Gemini Model Info */}
            <View
              style={[
                styles.modelCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="sparkles" size={20} color="#F59E0B" />
              <View style={styles.modelInfo}>
                <Text style={[styles.modelName, { color: colors.textPrimary }]}>
                  Gemini 3.5 Flash
                </Text>
                <Text style={[styles.modelDetail, { color: colors.textMuted }]}>
                  Powering all agent reasoning • 4 tool declarations active
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* Agent Traces */}
            {MOCK_TRACES.map((trace) => {
              const agent = AgentInfo[trace.agent];
              const isExpanded = expandedTrace === trace.id;
              return (
                <TouchableOpacity
                  key={trace.id}
                  style={[
                    styles.traceCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setExpandedTrace(isExpanded ? null : trace.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.traceHeader}>
                    <View
                      style={[
                        styles.traceIcon,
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
                      style={[styles.traceName, { color: colors.textPrimary }]}
                    >
                      {agent.label}
                    </Text>
                    <Ionicons
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={colors.textMuted}
                    />
                  </View>
                  {isExpanded && (
                    <View style={styles.traceSteps}>
                      {trace.steps.map((step, i) => (
                        <View key={i} style={styles.traceStep}>
                          <View style={styles.traceStepLine}>
                            <View
                              style={[
                                styles.traceStepDot,
                                {
                                  backgroundColor:
                                    traceStatusColors[step.status],
                                },
                              ]}
                            />
                            {i < trace.steps.length - 1 && (
                              <View
                                style={[
                                  styles.traceStepConnector,
                                  { backgroundColor: colors.border },
                                ]}
                              />
                            )}
                          </View>
                          <View style={styles.traceStepContent}>
                            <Text
                              style={[
                                styles.traceStepTitle,
                                { color: colors.textPrimary },
                              ]}
                            >
                              {step.title}
                            </Text>
                            <Text
                              style={[
                                styles.traceStepDetail,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {step.detail}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </>
        )}

        <View style={{ height: Platform.OS === "ios" ? 120 : 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  },
  headerSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  workflowButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.round,
  },
  workflowButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  // Tab Bar
  tabBar: {
    flexDirection: "row",
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  tabText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  content: { flex: 1 },
  // Pipeline
  pipeline: {
    paddingHorizontal: Spacing.xl,
  },
  pipelineStep: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  pipelineStepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  pipelineIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pipelineInfo: {
    flex: 1,
    gap: 4,
  },
  pipelineName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  pipelineMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  duration: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  pipelineIO: {
    alignItems: "center",
  },
  ioText: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  pipelineSummary: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.sm,
    lineHeight: 20,
  },
  connector: {
    alignItems: "center",
    paddingVertical: 2,
  },
  connectorLine: {
    width: 2,
    height: 8,
  },
  // Model Card
  modelCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  modelInfo: { flex: 1 },
  modelName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  modelDetail: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  // Traces
  traceCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  traceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  traceIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  traceName: {
    flex: 1,
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  traceSteps: {
    marginTop: Spacing.lg,
    marginLeft: Spacing.sm,
  },
  traceStep: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  traceStepLine: {
    alignItems: "center",
    width: 16,
  },
  traceStepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  traceStepConnector: {
    width: 2,
    flex: 1,
    marginVertical: 2,
  },
  traceStepContent: {
    flex: 1,
    paddingBottom: Spacing.md,
  },
  traceStepTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  traceStepDetail: {
    fontSize: FontSizes.sm,
    marginTop: 2,
    lineHeight: 20,
  },
});
