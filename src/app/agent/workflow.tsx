/**
 * Workflow Pipeline Screen — Full multi-agent workflow visualization
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from '@/constants/theme';
import { AgentInfo } from '@/constants/crisisTypes';

const WORKFLOW_DATA = {
  status: 'completed',
  totalDuration: '16.2s',
  agents: [
    {
      name: 'signal_ingestion' as const,
      status: 'completed',
      startTime: '15:15:02',
      endTime: '15:15:03',
      duration: '1.2s',
      input: '6 raw signals',
      output: '6 processed signals',
      decision: 'All signals valid. Detected 2 Urdu signals — translated. Extracted 3 locations.',
      toolsCalled: ['Gemini NLP', 'Language Detection', 'Entity Extraction'],
    },
    {
      name: 'crisis_detection' as const,
      status: 'completed',
      startTime: '15:15:04',
      endTime: '15:15:07',
      duration: '2.8s',
      input: '6 processed signals',
      output: '3 crisis events',
      decision: 'Clustered signals by location. G-10 cluster has 4 corroborating sources → CRITICAL. IJP Road → HIGH. Blue Area → MEDIUM.',
      toolsCalled: ['Gemini Reasoning', 'Signal Clustering', 'Cross-Correlation'],
    },
    {
      name: 'action_planning' as const,
      status: 'completed',
      startTime: '15:15:07',
      endTime: '15:15:09',
      duration: '1.9s',
      input: '3 crisis events',
      output: '12 coordinated actions',
      decision: 'G-10 requires immediate dispatch (P1). Computed 3 alternate traffic routes. Generated bilingual alert for 15K users.',
      toolsCalled: ['Gemini Planning', 'Google Routes API', 'Alert Generator'],
    },
    {
      name: 'simulation' as const,
      status: 'completed',
      startTime: '15:15:10',
      endTime: '15:15:18',
      duration: '8.3s',
      input: '12 actions',
      output: 'Complete simulation with metrics',
      decision: 'Simulated all 12 actions. Traffic rerouting reduces congestion by 57%. Rescue ETA: 8min. 15,247 users reached.',
      toolsCalled: ['Traffic Simulator', 'Dispatch Simulator', 'Alert Simulator', 'Metrics Calculator'],
    },
  ],
  communications: [
    { from: 'Orchestrator', to: 'Signal Ingestion', message: 'Process 6 incoming signals', time: '15:15:02' },
    { from: 'Signal Ingestion', to: 'Orchestrator', message: '6 signals processed. 2 Urdu translated. 3 locations extracted.', time: '15:15:03' },
    { from: 'Orchestrator', to: 'Crisis Detection', message: 'Analyze 6 processed signals for crisis patterns', time: '15:15:04' },
    { from: 'Crisis Detection', to: 'Orchestrator', message: 'ALERT: 3 crises detected. G-10 CRITICAL (92% confidence)', time: '15:15:07' },
    { from: 'Orchestrator', to: 'Action Planning', message: 'Generate response plan for 3 crises (G-10 priority)', time: '15:15:07' },
    { from: 'Action Planning', to: 'Orchestrator', message: '12 actions planned: 4 routing, 3 dispatch, 3 alerts, 2 resources', time: '15:15:09' },
    { from: 'Orchestrator', to: 'Simulation', message: 'Simulate execution of 12-action response plan', time: '15:15:10' },
    { from: 'Simulation', to: 'Orchestrator', message: 'Simulation complete. 63% overall improvement. All metrics positive.', time: '15:15:18' },
  ],
};

const agentColors: Record<string, string> = {
  Orchestrator: '#3B82F6',
  'Signal Ingestion': '#06B6D4',
  'Crisis Detection': '#F59E0B',
  'Action Planning': '#10B981',
  Simulation: '#8B5CF6',
};

export default function WorkflowScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'pipeline' | 'comms'>('pipeline');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.summaryRow}>
          <Ionicons name="git-network" size={24} color={colors.primary} />
          <View>
            <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
              Multi-Agent Pipeline
            </Text>
            <Text style={[styles.summaryMeta, { color: colors.textMuted }]}>
              {WORKFLOW_DATA.totalDuration} • 4 agents • {WORKFLOW_DATA.status.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={[styles.summaryDesc, { color: colors.textSecondary }]}>
          Orchestrated by Google Antigravity using Gemini 3.5 Flash with structured output and function calling.
        </Text>
      </View>

      {/* Tab Switcher */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'pipeline' && { backgroundColor: colors.primaryGlow }]}
          onPress={() => setActiveTab('pipeline')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'pipeline' ? colors.primary : colors.textSecondary }]}>
            Pipeline
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'comms' && { backgroundColor: colors.primaryGlow }]}
          onPress={() => setActiveTab('comms')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'comms' ? colors.primary : colors.textSecondary }]}>
            Agent Comms
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'pipeline' ? (
        <View style={styles.pipelineContainer}>
          {WORKFLOW_DATA.agents.map((agent, index) => {
            const info = AgentInfo[agent.name];
            return (
              <View key={agent.name}>
                <View style={[styles.agentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {/* Header */}
                  <View style={styles.agentHeader}>
                    <View style={[styles.agentIcon, { backgroundColor: info.color + '20' }]}>
                      <Ionicons name={info.icon as any} size={22} color={info.color} />
                    </View>
                    <View style={styles.agentInfo}>
                      <Text style={[styles.agentName, { color: colors.textPrimary }]}>{info.label}</Text>
                      <Text style={[styles.agentTiming, { color: colors.textMuted }]}>
                        {agent.startTime} → {agent.endTime} ({agent.duration})
                      </Text>
                    </View>
                    <View style={[styles.completedBadge, { backgroundColor: '#10B98120' }]}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    </View>
                  </View>

                  {/* IO */}
                  <View style={styles.ioRow}>
                    <View style={[styles.ioBox, { backgroundColor: colors.surfaceElevated }]}>
                      <Text style={[styles.ioLabel, { color: colors.textMuted }]}>IN</Text>
                      <Text style={[styles.ioValue, { color: colors.textPrimary }]}>{agent.input}</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color={colors.textMuted} />
                    <View style={[styles.ioBox, { backgroundColor: '#10B98108' }]}>
                      <Text style={[styles.ioLabel, { color: '#10B981' }]}>OUT</Text>
                      <Text style={[styles.ioValue, { color: colors.textPrimary }]}>{agent.output}</Text>
                    </View>
                  </View>

                  {/* Decision */}
                  <View style={[styles.decisionBox, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons name="bulb" size={14} color="#F59E0B" />
                    <Text style={[styles.decisionText, { color: colors.textSecondary }]}>
                      {agent.decision}
                    </Text>
                  </View>

                  {/* Tools */}
                  <View style={styles.toolsRow}>
                    {agent.toolsCalled.map((tool) => (
                      <View key={tool} style={[styles.toolChip, { backgroundColor: colors.surfaceElevated }]}>
                        <Text style={[styles.toolText, { color: colors.textMuted }]}>{tool}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Connector */}
                {index < WORKFLOW_DATA.agents.length - 1 && (
                  <View style={styles.connector}>
                    <View style={[styles.connectorLine, { backgroundColor: info.color }]} />
                    <Ionicons name="arrow-down" size={16} color={info.color} />
                    <View style={[styles.connectorLine, { backgroundColor: AgentInfo[WORKFLOW_DATA.agents[index + 1].name].color }]} />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.commsContainer}>
          {WORKFLOW_DATA.communications.map((comm, i) => {
            const fromColor = agentColors[comm.from] || '#6B7280';
            const isOrchestrator = comm.from === 'Orchestrator';
            return (
              <View
                key={i}
                style={[
                  styles.commBubble,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderLeftColor: fromColor,
                    borderLeftWidth: 3,
                    alignSelf: isOrchestrator ? 'flex-start' : 'flex-end',
                    marginLeft: isOrchestrator ? 0 : Spacing.xxl,
                    marginRight: isOrchestrator ? Spacing.xxl : 0,
                  },
                ]}
              >
                <View style={styles.commHeader}>
                  <Text style={[styles.commFrom, { color: fromColor }]}>{comm.from}</Text>
                  <Ionicons name="arrow-forward" size={12} color={colors.textMuted} />
                  <Text style={[styles.commTo, { color: colors.textSecondary }]}>{comm.to}</Text>
                  <Text style={[styles.commTime, { color: colors.textMuted }]}>{comm.time}</Text>
                </View>
                <Text style={[styles.commMessage, { color: colors.textPrimary }]}>{comm.message}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* View Full Trace */}
      <TouchableOpacity
        style={[styles.traceButton, { borderColor: colors.border }]}
        onPress={() => router.push('/agent/trace' as any)}
      >
        <Ionicons name="code-slash" size={20} color={colors.primary} />
        <Text style={[styles.traceButtonText, { color: colors.primary }]}>View Full Trace Log</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summaryCard: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    gap: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  summaryTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  summaryMeta: {
    fontSize: FontSizes.sm,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  summaryDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  tabText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  // Pipeline
  pipelineContainer: {
    paddingHorizontal: Spacing.lg,
  },
  agentCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  agentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  agentIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentInfo: { flex: 1 },
  agentName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  agentTiming: {
    fontSize: FontSizes.sm,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  completedBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ioBox: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  ioLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  ioValue: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginTop: 2,
  },
  decisionBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: 'flex-start',
  },
  decisionText: {
    flex: 1,
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  toolsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  toolChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
  },
  toolText: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  connector: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  connectorLine: {
    width: 2,
    height: 8,
  },
  // Communications
  commsContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  commBubble: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
    maxWidth: '85%',
  },
  commHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  commFrom: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  commTo: {
    fontSize: FontSizes.sm,
  },
  commTime: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginLeft: 'auto',
  },
  commMessage: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  // Trace Button
  traceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  traceButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
});
