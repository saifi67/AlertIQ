/**
 * Agent Trace Screen — Detailed reasoning trace log
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from '@/constants/theme';
import { AgentInfo } from '@/constants/crisisTypes';
import { useAgentStore } from '@/store/agentStore';

const FULL_TRACE = {
  pipelineId: 'PLN-2024-0517-001',
  startedAt: '15:15:02',
  completedAt: '15:15:18',
  totalDuration: '16.2s',
  model: 'gemini-3.5-flash',
  agents: [
    {
      name: 'Signal Ingestion Agent',
      icon: 'download',
      color: '#06B6D4',
      duration: '1.2s',
      tokensUsed: 1250,
      steps: [
        {
          step: 1,
          action: 'RECEIVE',
          title: 'Received 6 raw signals',
          input: '6 signals: [social_media×2, weather×1, traffic×1, user_report×1, emergency×1]',
          output: 'Queue: 6 signals pending processing',
          timestamp: '15:15:02.100',
        },
        {
          step: 2,
          action: 'DETECT_LANGUAGE',
          title: 'Language Detection & Classification',
          input: '"G-10 mein pani bhar gaya hai, gaariyan phans gayi hain"',
          output: 'Language: Roman Urdu (ur-Latn), Confidence: 0.97',
          timestamp: '15:15:02.350',
        },
        {
          step: 3,
          action: 'NORMALIZE',
          title: 'NLP Normalization',
          input: 'Raw: "pani bhar gaya" / "gaariyan phans gayi"',
          output: 'Normalized: "water_accumulation" / "vehicles_stranded" → Crisis Type: FLOOD',
          timestamp: '15:15:02.800',
        },
        {
          step: 4,
          action: 'EXTRACT',
          title: 'Entity Extraction',
          input: 'All 6 signals',
          output: 'Locations: [G-10, IJP Road, Blue Area] | Types: [flood, accident, blockage] | Severity hints: [critical, high, medium]',
          timestamp: '15:15:03.200',
        },
      ],
    },
    {
      name: 'Crisis Detection Agent',
      icon: 'scan',
      color: '#F59E0B',
      duration: '2.8s',
      tokensUsed: 2100,
      steps: [
        {
          step: 1,
          action: 'CLUSTER',
          title: 'Signal Clustering',
          input: '6 processed signals with location data',
          output: 'Cluster 1: G-10 area (4 signals, radius 1.2km) | Cluster 2: IJP Road (1 signal) | Cluster 3: Blue Area (1 signal)',
          timestamp: '15:15:04.000',
        },
        {
          step: 2,
          action: 'CORRELATE',
          title: 'Cross-Source Correlation',
          input: 'Cluster 1: social_media + weather + traffic + user_report',
          output: 'Correlation: HIGH (4 independent sources confirm flooding) | Weather: 87mm rainfall | Traffic: 92% congestion | Social: 2 posts',
          timestamp: '15:15:04.800',
        },
        {
          step: 3,
          action: 'ASSESS',
          title: 'Severity Assessment (Gemini)',
          input: '{"cluster": "G-10", "sources": 4, "weather": "severe", "traffic": "blocked"}',
          output: '{"severity": "CRITICAL", "confidence": 0.92, "reason": "Multiple corroborating sources + extreme weather conditions + road infrastructure impact"}',
          timestamp: '15:15:06.000',
        },
        {
          step: 4,
          action: 'DECLARE',
          title: 'Crisis Declaration',
          input: 'Assessment: CRITICAL, 92% confidence',
          output: 'CRISIS DECLARED: Urban Flooding in G-10 Sector, Islamabad. Priority: 1 (Life Safety)',
          timestamp: '15:15:06.800',
        },
      ],
    },
    {
      name: 'Action Planning Agent',
      icon: 'list',
      color: '#10B981',
      duration: '1.9s',
      tokensUsed: 1800,
      steps: [
        {
          step: 1,
          action: 'PRIORITIZE',
          title: 'Priority Assessment',
          input: 'Crisis: Urban Flooding, Severity: CRITICAL',
          output: 'Priority 1 (Life Safety) → Immediate dispatch required | Priority 2 (Traffic) → Rerouting needed',
          timestamp: '15:15:07.000',
        },
        {
          step: 2,
          action: 'PLAN_ROUTES',
          title: 'Route Optimization (Gemini + Maps)',
          input: 'Blocked area: G-10 (33.669°N, 73.017°E), radius 1.5km',
          output: 'Alt Route 1: G-10 → F-8 via Margalla Rd (ETA +5min) | Alt Route 2: G-10 → E-11 via St 89 (ETA +8min) | Alt Route 3: G-10 → I-8 via 9th Ave (ETA +3min)',
          timestamp: '15:15:08.000',
        },
        {
          step: 3,
          action: 'PLAN_DISPATCH',
          title: 'Emergency Resource Allocation',
          input: 'Available: 12 engines, 4 rescue teams, 8 ambulances',
          output: 'Assigned: Rescue 1122 Unit 7 (Water Rescue, ETA 8min) + Unit 12 (Road Clearing, ETA 12min) + Ambulance 3 (Standby)',
          timestamp: '15:15:08.500',
        },
        {
          step: 4,
          action: 'PLAN_ALERT',
          title: 'Public Alert Generation (Gemini)',
          input: 'Target: 3km radius from G-10, Languages: en, ur',
          output: 'Alert EN: "FLOOD ALERT: Avoid G-10 area. Heavy flooding..." | Alert UR: "سیلاب وارننگ: جی-10 سے دور رہیں..." | Target: 15,247 users',
          timestamp: '15:15:08.900',
        },
      ],
    },
  ],
};

const actionColors: Record<string, string> = {
  RECEIVE: '#06B6D4',
  DETECT_LANGUAGE: '#8B5CF6',
  NORMALIZE: '#3B82F6',
  EXTRACT: '#10B981',
  CLUSTER: '#06B6D4',
  CORRELATE: '#F59E0B',
  ASSESS: '#EF4444',
  DECLARE: '#DC2626',
  PRIORITIZE: '#EF4444',
  PLAN_ROUTES: '#3B82F6',
  PLAN_DISPATCH: '#EF4444',
  PLAN_ALERT: '#F59E0B',
};

export default function AgentTraceScreen() {
  const { colors } = useTheme();
  const traces = useAgentStore((state) => state.traces);

  let displayTrace = FULL_TRACE;

  if (traces.length > 0) {
    const totalMs = traces.reduce((acc, t) => acc + (t.totalDurationMs || 0), 0);
    const totalDurationStr = `${(totalMs / 1000).toFixed(1)}s`;
    
    const startVal = traces[0]?.startedAt;
    const endVal = traces[traces.length - 1]?.completedAt;
    const startedAtTime = startVal ? new Date(startVal as any).toLocaleTimeString() : '--:--:--';
    const completedAtTime = endVal ? new Date(endVal as any).toLocaleTimeString() : '--:--:--';

    const mappedAgents = traces.map((trace) => {
      const info = AgentInfo[trace.agentName] || AgentInfo.orchestrator;
      const durationStr = trace.totalDurationMs ? `${(trace.totalDurationMs / 1000).toFixed(1)}s` : '0s';
      
      const mappedSteps = trace.steps.map((step, idx) => {
        const stepTime = step.timestamp ? new Date(step.timestamp as any).toLocaleTimeString() : '--:--:--';
        return {
          step: step.step || (idx + 1),
          action: step.action.toUpperCase(),
          title: step.title || `${step.action} execution`,
          input: step.input,
          output: step.output,
          timestamp: stepTime,
        };
      });

      return {
        name: info.label,
        icon: info.icon,
        color: info.color,
        duration: durationStr,
        tokensUsed: trace.totalTokensUsed || 0,
        steps: mappedSteps,
      };
    });

    displayTrace = {
      pipelineId: traces[0]?.pipelineId || 'PLN-DYN-001',
      startedAt: startedAtTime,
      completedAt: completedAtTime,
      totalDuration: totalDurationStr,
      model: 'Gemini Flash 1.5',
      agents: mappedAgents,
    };
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Pipeline Info */}
        <View style={[styles.pipelineCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.pipelineRow}>
            <Text style={[styles.pipelineId, { color: colors.primary }]}>{displayTrace.pipelineId}</Text>
            <Text style={[styles.pipelineDuration, { color: '#10B981' }]}>
              ✓ {displayTrace.totalDuration}
            </Text>
          </View>
          <View style={styles.pipelineMeta}>
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              {displayTrace.startedAt} → {displayTrace.completedAt}
            </Text>
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              Model: {displayTrace.model}
            </Text>
          </View>
        </View>

        {/* Agent Traces */}
        {displayTrace.agents.map((agent) => (
          <View key={agent.name} style={[styles.agentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.agentHeader}>
              <View style={[styles.agentIcon, { backgroundColor: agent.color + '20' }]}>
                <Ionicons name={agent.icon as any} size={20} color={agent.color} />
              </View>
              <View style={styles.agentInfo}>
                <Text style={[styles.agentName, { color: colors.textPrimary }]}>{agent.name}</Text>
                <Text style={[styles.agentMeta, { color: colors.textMuted }]}>
                  Duration: {agent.duration} • Tokens: {agent.tokensUsed}
                </Text>
              </View>
            </View>

            {/* Steps */}
            {agent.steps.map((step, i) => (
              <View key={i} style={styles.stepContainer}>
                <View style={styles.stepTimeline}>
                  <View style={[styles.stepNumber, { backgroundColor: (actionColors[step.action] || '#6B7280') + '20' }]}>
                    <Text style={[styles.stepNumText, { color: actionColors[step.action] || '#6B7280' }]}>
                      {step.step}
                    </Text>
                  </View>
                  {i < agent.steps.length - 1 && (
                    <View style={[styles.stepLine, { backgroundColor: colors.border }]} />
                  )}
                </View>
                <View style={styles.stepContent}>
                  <View style={styles.stepHeader}>
                    <View style={[styles.actionBadge, { backgroundColor: (actionColors[step.action] || '#6B7280') + '15' }]}>
                      <Text style={[styles.actionText, { color: actionColors[step.action] || '#6B7280' }]}>
                        {step.action}
                      </Text>
                    </View>
                    <Text style={[styles.stepTimestamp, { color: colors.textMuted }]}>
                      {step.timestamp}
                    </Text>
                  </View>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{step.title}</Text>
                  <View style={[styles.ioBox, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.ioLabel, { color: colors.textMuted }]}>INPUT</Text>
                    <Text style={[styles.ioText, { color: colors.textSecondary }]}>{step.input}</Text>
                  </View>
                  <View style={[styles.ioBox, { backgroundColor: '#10B98108' }]}>
                    <Text style={[styles.ioLabel, { color: '#10B981' }]}>OUTPUT</Text>
                    <Text style={[styles.ioText, { color: colors.textPrimary }]}>{step.output}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Pipeline Card
  pipelineCard: {
    margin: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  pipelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pipelineId: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pipelineDuration: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  pipelineMeta: {
    gap: 2,
  },
  metaText: {
    fontSize: FontSizes.sm,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  // Agent Card
  agentCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  agentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentInfo: { flex: 1 },
  agentName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  agentMeta: {
    fontSize: FontSizes.sm,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  // Steps
  stepContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  stepTimeline: {
    alignItems: 'center',
    width: 28,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  stepLine: {
    width: 2,
    flex: 1,
    marginVertical: 2,
  },
  stepContent: {
    flex: 1,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  actionText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  stepTimestamp: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  stepTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  ioBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  ioLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  ioText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});
