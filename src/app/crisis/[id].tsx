/**
 * Crisis Detail Screen — Full crisis analysis with signals, severity, and actions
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
  SeverityColors,
} from '@/constants/theme';
import { CrisisTypes } from '@/constants/crisisTypes';

// ─── Mock Data ────────────────────────────────────────────────────
const MOCK_CRISIS_DETAIL = {
  id: 'crisis-001',
  type: 'flood',
  title: 'Urban Flooding — G-10 Sector',
  titleUrdu: 'شہری سیلاب — جی-10 سیکٹر',
  location: 'G-10 Markaz, Islamabad',
  severity: 'critical' as const,
  confidence: 0.92,
  createdAt: Date.now() - 1800000,
  updatedAt: Date.now() - 300000,
  status: 'active',
  description: 'Severe urban flooding in G-10 sector due to heavy monsoon rainfall. Multiple roads submerged, vehicles stranded, and residents reporting water entering ground floor homes.',
  descriptionUrdu: 'شدید مون سون بارش کی وجہ سے جی-10 سیکٹر میں شدید شہری سیلاب۔ متعدد سڑکیں زیر آب، گاڑیاں پھنسی ہوئی ہیں، اور رہائشی نچلی منزلوں میں پانی آنے کی اطلاع دے رہے ہیں۔',
  impact: {
    affectedArea: '3.2 km²',
    vehiclesStranded: 45,
    roadsBlocked: 6,
    populationAffected: '~12,000',
  },
  signals: [
    { source: 'Social Media', text: 'G-10 mein pani bhar gaya hai, gaariyan phans gayi hain 😰', confidence: 0.95 },
    { source: 'Weather', text: 'Severe thunderstorm: 87mm rainfall recorded in last 2 hours', confidence: 0.99 },
    { source: 'Traffic', text: 'Traffic congestion spike: 92% on 4 routes through G-10', confidence: 0.91 },
    { source: 'User Report', text: 'Multiple citizen reports of road flooding near G-10 Markaz', confidence: 0.88 },
  ],
  actions: [
    { id: 'a1', type: 'reroute', title: 'Reroute traffic via F-8/E-11', status: 'executed', priority: 'high' },
    { id: 'a2', type: 'dispatch', title: 'Dispatch Rescue 1122 Unit 7 + Unit 12', status: 'executed', priority: 'critical' },
    { id: 'a3', type: 'alert', title: 'Send flood alert to 15,000 users in affected area', status: 'executed', priority: 'high' },
    { id: 'a4', type: 'resource', title: 'Deploy water pumps to drain low-lying areas', status: 'pending', priority: 'medium' },
  ],
  timeline: [
    { time: '14:30', event: 'Heavy rainfall begins', type: 'info' },
    { time: '15:00', event: 'First social media reports of flooding', type: 'warning' },
    { time: '15:10', event: 'Weather alert triggered: SEVERE', type: 'danger' },
    { time: '15:15', event: 'CIRO detects crisis (92% confidence)', type: 'danger' },
    { time: '15:17', event: 'Action plan generated (7 actions)', type: 'info' },
    { time: '15:18', event: 'Traffic rerouting simulated', type: 'success' },
    { time: '15:20', event: 'Rescue 1122 dispatched', type: 'success' },
    { time: '15:22', event: 'Public alert sent (15K users)', type: 'success' },
  ],
};

const actionIcons: Record<string, string> = {
  reroute: 'git-branch',
  dispatch: 'medkit',
  alert: 'megaphone',
  resource: 'construct',
};

const actionStatusColors: Record<string, string> = {
  executed: '#10B981',
  pending: '#F59E0B',
  failed: '#EF4444',
};

const timelineTypeColors: Record<string, string> = {
  info: '#06B6D4',
  warning: '#F59E0B',
  danger: '#EF4444',
  success: '#10B981',
};

import { useCrisisStore } from '@/store/crisisStore';

export default function CrisisDetailScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const activeCrises = useCrisisStore((state) => state.activeCrises);
  const actionPlans = useCrisisStore((state) => state.actionPlans);
  
  const storeCrisis = activeCrises.find((c) => c.id === id);
  const plan = storeCrisis ? actionPlans[storeCrisis.id] : null;

  const crisis = storeCrisis ? {
    id: storeCrisis.id,
    type: storeCrisis.type,
    title: storeCrisis.title,
    titleUrdu: storeCrisis.type === 'flood' ? 'شہری سیلاب — جی-10 سیکٹر' : 'ہنگامی صورتحال',
    location: storeCrisis.location.name,
    severity: storeCrisis.severity,
    confidence: storeCrisis.confidence,
    createdAt: Date.parse(storeCrisis.startTime) || Date.now() - 1800000,
    updatedAt: Date.parse(storeCrisis.lastUpdated) || Date.now() - 300000,
    status: storeCrisis.status,
    description: storeCrisis.description,
    descriptionUrdu: storeCrisis.explanation || '',
    impact: {
      affectedArea: `${storeCrisis.affectedArea.radiusKm} km radius`,
      vehiclesStranded: storeCrisis.type === 'flood' ? 45 : 0,
      roadsBlocked: storeCrisis.type === 'flood' ? 6 : 1,
      populationAffected: `~${storeCrisis.affectedArea.estimatedPopulation.toLocaleString()}`,
    },
    signals: storeCrisis.signals.map(s => ({
      source: s.source.replace('_', ' ').toUpperCase(),
      text: s.content,
      confidence: s.confidence
    })),
    actions: plan ? plan.actions.map(a => ({
      id: a.id,
      type: a.category === 'traffic_rerouting' ? 'reroute' : a.category === 'emergency_dispatch' ? 'dispatch' : a.category === 'public_alert' ? 'alert' : 'resource',
      title: a.title,
      status: a.status === 'pending' ? 'pending' : 'executed',
      priority: a.priority
    })) : MOCK_CRISIS_DETAIL.actions,
    timeline: storeCrisis.signals.slice(0, 4).map((s, idx) => ({
      time: new Date(Date.parse(s.timestamp) || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      event: s.content,
      type: s.severity === 'critical' || s.severity === 'extreme' ? 'danger' : s.severity === 'high' ? 'warning' : 'info'
    }))
  } : MOCK_CRISIS_DETAIL;

  const crisisType = CrisisTypes[crisis.type] || CrisisTypes.flood;
  const severityColor = SeverityColors[crisis.severity] || '#6B7280';

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Crisis Header Card */}
        <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: severityColor }]}>
          <View style={styles.headerRow}>
            <View style={[styles.typeIcon, { backgroundColor: severityColor + '20' }]}>
              <Ionicons name={(crisisType?.icon || 'alert-circle') as any} size={28} color={severityColor} />
            </View>
            <View style={styles.headerInfo}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{crisis.title}</Text>
              <Text style={[styles.titleUrdu, { color: colors.textSecondary }]}>{crisis.titleUrdu}</Text>
            </View>
          </View>
          <View style={styles.headerMeta}>
            <View style={[styles.severityBadge, { backgroundColor: severityColor + '20' }]}>
              <Text style={[styles.severityText, { color: severityColor }]}>
                {crisis.severity.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.confidenceBadge, { backgroundColor: colors.primaryGlow }]}>
              <Ionicons name="analytics" size={14} color={colors.primary} />
              <Text style={[styles.confidenceText, { color: colors.primary }]}>
                {Math.round(crisis.confidence * 100)}% Confidence
              </Text>
            </View>
          </View>
          <Text style={[styles.location, { color: colors.textSecondary }]}>
            <Ionicons name="location" size={14} /> {crisis.location}
          </Text>
        </View>

        {/* Description */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SITUATION ANALYSIS</Text>
          <Text style={[styles.description, { color: colors.textPrimary }]}>{crisis.description}</Text>
          <Text style={[styles.descriptionUrdu, { color: colors.textSecondary }]}>{crisis.descriptionUrdu}</Text>
        </View>

        {/* Impact Metrics */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>IMPACT ASSESSMENT</Text>
          <View style={styles.metricsGrid}>
            <MetricBox label="Affected Area" value={crisis.impact.affectedArea} icon="resize" color="#EF4444" colors={colors} />
            <MetricBox label="Vehicles" value={crisis.impact.vehiclesStranded.toString()} icon="car" color="#F59E0B" colors={colors} />
            <MetricBox label="Roads Blocked" value={crisis.impact.roadsBlocked.toString()} icon="close-circle" color="#F97316" colors={colors} />
            <MetricBox label="Population" value={crisis.impact.populationAffected} icon="people" color="#8B5CF6" colors={colors} />
          </View>
        </View>

        {/* Signal Sources */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>CORROBORATING SIGNALS</Text>
          {crisis.signals.map((signal, i) => (
            <View key={i} style={[styles.signalRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.signalBadge, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.signalSource, { color: colors.primary }]}>{signal.source}</Text>
              </View>
              <Text style={[styles.signalText, { color: colors.textPrimary }]} numberOfLines={2}>{signal.text}</Text>
              <Text style={[styles.signalConf, { color: '#10B981' }]}>{Math.round(signal.confidence * 100)}%</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>RESPONSE ACTIONS</Text>
            <TouchableOpacity onPress={() => router.push(`/crisis/action-plan?crisisId=${crisis.id}` as any)}>
              <Text style={[styles.viewAll, { color: colors.primary }]}>View Plan →</Text>
            </TouchableOpacity>
          </View>
          {crisis.actions.map((action) => (
            <View key={action.id} style={[styles.actionRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.actionIcon, { backgroundColor: actionStatusColors[action.status] + '15' }]}>
                <Ionicons name={(actionIcons[action.type] || 'flash') as any} size={18} color={actionStatusColors[action.status]} />
              </View>
              <View style={styles.actionInfo}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{action.title}</Text>
                <Text style={[styles.actionStatus, { color: actionStatusColors[action.status] }]}>
                  {action.status.toUpperCase()}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Timeline */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>EVENT TIMELINE</Text>
          {crisis.timeline.map((event, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, { backgroundColor: timelineTypeColors[event.type] }]} />
                {i < crisis.timeline.length - 1 && (
                  <View style={[styles.timelineConnector, { backgroundColor: colors.border }]} />
                )}
              </View>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTime, { color: colors.textMuted }]}>{event.time}</Text>
                <Text style={[styles.timelineEvent, { color: colors.textPrimary }]}>{event.event}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push(`/crisis/simulation?crisisId=${crisis.id}` as any)}
          >
            <Ionicons name="play-circle" size={22} color="#fff" />
            <Text style={styles.primaryButtonText}>View Simulation</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
            onPress={() => router.push(`/crisis/outcome?crisisId=${crisis.id}` as any)}
          >
            <Ionicons name="bar-chart" size={20} color={colors.primary} />
            <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>Outcome Report</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricBox({ label, value, icon, color, colors }: {
  label: string; value: string; icon: string; color: string; colors: any;
}) {
  return (
    <View style={[styles.metricBox, { backgroundColor: colors.surfaceElevated }]}>
      <Ionicons name={icon as any} size={20} color={color} />
      <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerCard: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderLeftWidth: 4,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  typeIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: { flex: 1 },
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  titleUrdu: {
    fontSize: FontSizes.md,
    marginTop: 2,
  },
  headerMeta: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  severityBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
  },
  severityText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
  },
  confidenceText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  location: {
    fontSize: FontSizes.md,
  },
  // Sections
  section: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  viewAll: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.md,
  },
  description: {
    fontSize: FontSizes.md,
    lineHeight: 24,
    marginBottom: Spacing.sm,
  },
  descriptionUrdu: {
    fontSize: FontSizes.md,
    lineHeight: 24,
    textAlign: 'right',
  },
  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  metricBox: {
    width: '48%',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  metricValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
  },
  metricLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
  },
  // Signals
  signalRow: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  signalBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  signalSource: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  signalText: {
    fontSize: FontSizes.md,
    lineHeight: 20,
  },
  signalConf: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  // Actions
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInfo: { flex: 1 },
  actionTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  actionStatus: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    marginTop: 2,
  },
  // Timeline
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 16,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    marginVertical: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.md,
  },
  timelineTime: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  timelineEvent: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
    marginTop: 2,
  },
  // Buttons
  actionButtons: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  secondaryButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
});
