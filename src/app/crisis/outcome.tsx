/**
 * Outcome Report Screen — Before vs After Impact Visualization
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from '@/constants/theme';

import { useLocalSearchParams } from 'expo-router';
import { useCrisisStore } from '@/store/crisisStore';
import { useAgentStore } from '@/store/agentStore';

const IMPACT_METRICS = [
  {
    label: 'Traffic Congestion',
    before: 92,
    after: 35,
    unit: '%',
    icon: 'car',
    color: '#EF4444',
    improved: true,
  },
  {
    label: 'Response Time',
    before: 45,
    after: 12,
    unit: 'min',
    icon: 'time',
    color: '#F59E0B',
    improved: true,
  },
  {
    label: 'People Alerted',
    before: 0,
    after: 15247,
    unit: '',
    icon: 'megaphone',
    color: '#3B82F6',
    improved: true,
  },
  {
    label: 'Rescue Units Deployed',
    before: 0,
    after: 3,
    unit: '',
    icon: 'medkit',
    color: '#10B981',
    improved: true,
  },
  {
    label: 'Roads Cleared',
    before: 0,
    after: 4,
    unit: '/6',
    icon: 'git-branch',
    color: '#8B5CF6',
    improved: true,
  },
  {
    label: 'Area Still Affected',
    before: 3.2,
    after: 1.1,
    unit: 'km²',
    icon: 'resize',
    color: '#F97316',
    improved: true,
  },
];

const SYSTEM_LOGS = [
  { time: '15:15:02', agent: 'Orchestrator', message: 'Pipeline initiated: Urban Flooding G-10', level: 'info' },
  { time: '15:15:03', agent: 'Ingestion', message: 'Processing 6 raw signals from 4 sources', level: 'info' },
  { time: '15:15:04', agent: 'Ingestion', message: 'NLP: Translated Roman Urdu → normalized entities', level: 'info' },
  { time: '15:15:06', agent: 'Detection', message: 'CRISIS DETECTED: Urban Flooding, Confidence 92%', level: 'danger' },
  { time: '15:15:07', agent: 'Detection', message: 'Cross-correlation: Weather + Social + Traffic = HIGH', level: 'warning' },
  { time: '15:15:09', agent: 'Planning', message: 'Generated 7 response actions (4 high priority)', level: 'success' },
  { time: '15:15:10', agent: 'Planning', message: 'Route optimization: 3 alternate routes computed', level: 'info' },
  { time: '15:15:12', agent: 'Simulation', message: 'Traffic rerouting simulated: 35% congestion reduction', level: 'success' },
  { time: '15:15:14', agent: 'Simulation', message: 'Dispatch simulated: Rescue 1122 Unit 7, ETA 8min', level: 'success' },
  { time: '15:15:16', agent: 'Simulation', message: 'Alert sent: 15,247 users (English + Urdu)', level: 'success' },
  { time: '15:15:18', agent: 'Orchestrator', message: 'Pipeline complete. Outcome: 63% improvement', level: 'success' },
];

const COMPARISON_DATA = [
  { label: 'Response Time', noAgent: 45, withAgent: 12 },
  { label: 'People Reached', noAgent: 200, withAgent: 15247 },
  { label: 'Roads Restored', noAgent: 1, withAgent: 4 },
  { label: 'Cost (est.)', noAgent: 500000, withAgent: 180000 },
];

const logLevelColors: Record<string, string> = {
  info: '#06B6D4',
  warning: '#F59E0B',
  danger: '#EF4444',
  success: '#10B981',
};

export default function OutcomeScreen() {
  const { colors } = useTheme();
  const { crisisId } = useLocalSearchParams();
  const [activeView, setActiveView] = useState<'metrics' | 'logs' | 'comparison'>('metrics');

  const activeCrises = useCrisisStore((state) => state.activeCrises);
  const simulationResults = useCrisisStore((state) => state.simulationResults);
  const agentTraces = useAgentStore((state) => state.traces);

  const targetCrisis = activeCrises.find((c) => c.id === crisisId) || activeCrises[0];
  const targetSimResult = targetCrisis ? simulationResults[targetCrisis.id] : null;

  let overallImprovement = 63;
  let summarySubtitle = 'CIRO response vs. no intervention';
  let displayMetrics = IMPACT_METRICS;
  let displayLogs = SYSTEM_LOGS;
  let displayComparison = COMPARISON_DATA;

  if (targetSimResult) {
    overallImprovement = targetSimResult.overallScore || 63;
    summarySubtitle = targetSimResult.summary || 'CIRO response vs. no intervention';
    
    displayMetrics = targetSimResult.beforeAfterScenarios.map((scenario) => {
      const isTraffic = scenario.metric.toLowerCase().includes('traffic') || scenario.metric.toLowerCase().includes('congestion');
      const isTime = scenario.metric.toLowerCase().includes('time') || scenario.metric.toLowerCase().includes('response');
      const isPeople = scenario.metric.toLowerCase().includes('people') || scenario.metric.toLowerCase().includes('alert') || scenario.metric.toLowerCase().includes('reach');
      const isRescue = scenario.metric.toLowerCase().includes('rescue') || scenario.metric.toLowerCase().includes('unit');
      const isRoad = scenario.metric.toLowerCase().includes('road') || scenario.metric.toLowerCase().includes('clear');
      
      const beforeVal = parseFloat(scenario.before) || 0;
      const afterVal = parseFloat(scenario.after) || 0;

      return {
        label: scenario.metric,
        before: beforeVal,
        after: afterVal,
        unit: scenario.before.replace(/[0-9.,]/g, '').trim(),
        icon: isTraffic ? 'car' : isTime ? 'time' : isPeople ? 'megaphone' : isRescue ? 'medkit' : isRoad ? 'git-branch' : 'resize',
        color: isTraffic ? '#EF4444' : isTime ? '#F59E0B' : isPeople ? '#3B82F6' : isRescue ? '#10B981' : isRoad ? '#8B5CF6' : '#F97316',
        improved: true,
      };
    });

    displayComparison = [
      {
        label: 'Response Time (min)',
        noAgent: targetSimResult.outcomeMetrics.responseTimeMinutes * 2 || 45,
        withAgent: targetSimResult.outcomeMetrics.responseTimeMinutes || 12,
      },
      {
        label: 'People Protected',
        noAgent: Math.round(targetSimResult.outcomeMetrics.populationProtected * 0.1) || 200,
        withAgent: targetSimResult.outcomeMetrics.populationProtected || 15247,
      },
      {
        label: 'Emergency Units',
        noAgent: 0,
        withAgent: targetSimResult.outcomeMetrics.emergencyUnitsDeployed || 3,
      },
      {
        label: 'Roads Cleared',
        noAgent: 0,
        withAgent: targetSimResult.outcomeMetrics.roadsCleared || 4,
      }
    ];
  }

  // Map real agent execution traces to the logs viewer
  if (agentTraces && agentTraces.length > 0) {
    const logs: Array<{ time: string; agent: string; message: string; level: string }> = [];
    agentTraces.forEach((trace) => {
      const startSecs = typeof trace.startedAt === 'number' ? trace.startedAt : Date.now();
      trace.steps.forEach((step, idx) => {
        const stepTime = step.timestamp ? new Date(step.timestamp) : new Date(startSecs + (idx * 1000));
        logs.push({
          time: stepTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          agent: trace.agentName.toUpperCase().replace('_', ' '),
          message: `${step.title || step.action}: ${step.output}`,
          level: step.action.includes('fail') || step.action.includes('error') ? 'danger' : step.action.includes('complete') ? 'success' : 'info'
        });
      });
    });
    if (logs.length > 0) {
      displayLogs = logs;
    }
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: '#10B98115', borderColor: '#10B981' }]}>
          <View style={styles.summaryHeader}>
            <Ionicons name="trending-up" size={28} color="#10B981" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
                {overallImprovement}% Overall Improvement
              </Text>
              <Text style={[styles.summarySubtitle, { color: colors.textSecondary }]}>
                {summarySubtitle}
              </Text>
            </View>
          </View>
        </View>

        {/* View Switcher */}
        <View style={[styles.viewSwitcher, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {(['metrics', 'logs', 'comparison'] as const).map((view) => (
            <TouchableOpacity
              key={view}
              style={[
                styles.viewTab,
                activeView === view && { backgroundColor: colors.primaryGlow },
              ]}
              onPress={() => setActiveView(view)}
            >
              <Text
                style={[
                  styles.viewTabText,
                  { color: activeView === view ? colors.primary : colors.textSecondary },
                ]}
              >
                {view === 'metrics' ? 'Impact' : view === 'logs' ? 'System Logs' : 'Comparison'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Metrics View */}
        {activeView === 'metrics' && (
          <View style={styles.metricsContainer}>
            {displayMetrics.map((metric) => {
              const improvement = metric.before > 0
                ? Math.round(Math.abs(metric.after - metric.before) / metric.before * 100)
                : 100;

              return (
                <View
                  key={metric.label}
                  style={[styles.metricCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.metricHeader}>
                    <View style={[styles.metricIcon, { backgroundColor: metric.color + '15' }]}>
                      <Ionicons name={metric.icon as any} size={20} color={metric.color} />
                    </View>
                    <Text style={[styles.metricLabel, { color: colors.textPrimary }]}>{metric.label}</Text>
                  </View>
                  <View style={styles.metricValues}>
                    <View style={styles.metricBefore}>
                      <Text style={[styles.metricValueLabel, { color: colors.textMuted }]}>Before</Text>
                      <Text style={[styles.metricValueText, { color: '#EF4444' }]}>
                        {metric.before.toLocaleString()}{metric.unit}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={colors.textMuted} />
                    <View style={styles.metricAfter}>
                      <Text style={[styles.metricValueLabel, { color: colors.textMuted }]}>After</Text>
                      <Text style={[styles.metricValueText, { color: '#10B981' }]}>
                        {metric.after.toLocaleString()}{metric.unit}
                      </Text>
                    </View>
                    <View style={[styles.improvementBadge, { backgroundColor: '#10B98120' }]}>
                      <Ionicons name="trending-up" size={14} color="#10B981" />
                      <Text style={styles.improvementText}>{improvement}%</Text>
                    </View>
                  </View>
                  {/* Progress Bar */}
                  <View style={styles.barContainer}>
                    <View style={[styles.barTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={[styles.barBefore, { width: `${Math.min(metric.before / (Math.max(metric.before, metric.after) || 1) * 100, 100)}%`, backgroundColor: '#EF444480' }]}
                      />
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={[styles.barAfter, { width: `${Math.min(metric.after / (Math.max(metric.before, metric.after) || 1) * 100, 100)}%`, backgroundColor: '#10B981' }]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* System Logs View */}
        {activeView === 'logs' && (
          <View style={[styles.logContainer, { backgroundColor: '#0A0E1A', borderColor: colors.border }]}>
            <View style={styles.logHeader}>
              <Text style={styles.logTitle}>CIRO System Log</Text>
              <View style={styles.logHeaderDots}>
                <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
                <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
                <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
              </View>
            </View>
            {displayLogs.map((log, i) => (
              <View key={i} style={styles.logLine}>
                <Text style={styles.logTime}>[{log.time}]</Text>
                <Text style={[styles.logAgent, { color: logLevelColors[log.level] || colors.primary }]}>
                  [{log.agent}]
                </Text>
                <Text style={styles.logMessage}>{log.message}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Comparison View */}
        {activeView === 'comparison' && (
          <View style={styles.comparisonContainer}>
            <Text style={[styles.comparisonTitle, { color: colors.textSecondary }]}>
              BASELINE COMPARISON: WITHOUT CIRO vs WITH CIRO
            </Text>
            {displayComparison.map((item) => (
              <View
                key={item.label}
                style={[styles.comparisonCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.comparisonLabel, { color: colors.textPrimary }]}>{item.label}</Text>
                <View style={styles.comparisonBars}>
                  <View style={styles.comparisonRow}>
                    <Text style={[styles.comparisonBarLabel, { color: '#EF4444' }]}>No Agent</Text>
                    <View style={[styles.comparisonBarTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={[styles.comparisonBarFill, {
                          backgroundColor: '#EF444480',
                          width: `${(item.noAgent / Math.max(item.noAgent, item.withAgent || 1)) * 100}%`,
                        }]}
                      />
                    </View>
                    <Text style={[styles.comparisonValue, { color: '#EF4444' }]}>
                      {item.noAgent.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={[styles.comparisonBarLabel, { color: '#10B981' }]}>CIRO</Text>
                    <View style={[styles.comparisonBarTrack, { backgroundColor: colors.surfaceElevated }]}>
                      <View
                        style={[styles.comparisonBarFill, {
                          backgroundColor: '#10B981',
                          width: `${(item.withAgent / Math.max(item.noAgent, item.withAgent || 1)) * 100}%`,
                        }]}
                      />
                    </View>
                    <Text style={[styles.comparisonValue, { color: '#10B981' }]}>
                      {item.withAgent.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Summary
  summaryCard: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  summaryTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  summarySubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  // View Switcher
  viewSwitcher: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 3,
  },
  viewTab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  viewTabText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  // Metrics
  metricsContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  metricCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  metricValues: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricBefore: { alignItems: 'center' },
  metricAfter: { alignItems: 'center' },
  metricValueLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValueText: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  improvementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
  },
  improvementText: {
    color: '#10B981',
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  barContainer: {
    gap: 4,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barBefore: {
    height: '100%',
    borderRadius: 4,
  },
  barAfter: {
    height: '100%',
    borderRadius: 4,
  },
  // Logs
  logContainer: {
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },
  logTitle: {
    color: '#9CA3AF',
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  logHeaderDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  logLine: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    flexWrap: 'wrap',
  },
  logTime: {
    color: '#6B7280',
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginRight: 4,
  },
  logAgent: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: FontWeights.bold,
    marginRight: 4,
  },
  logMessage: {
    color: '#D1D5DB',
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    flex: 1,
  },
  // Comparison
  comparisonContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  comparisonTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  comparisonCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  comparisonLabel: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  comparisonBars: {
    gap: Spacing.sm,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  comparisonBarLabel: {
    width: 60,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  comparisonBarTrack: {
    flex: 1,
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  comparisonBarFill: {
    height: '100%',
    borderRadius: 8,
  },
  comparisonValue: {
    width: 55,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    textAlign: 'right',
  },
});
