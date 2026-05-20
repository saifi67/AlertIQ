/**
 * Dashboard Screen — AlertIQ Command Center
 * Shows live crisis overview, stats, active alerts, and signal feed
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
  Shadows,
  SeverityColors,
} from '@/constants/theme';
import { AgentInfo, CrisisTypes } from '@/constants/crisisTypes';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Mock Data for Demo ──────────────────────────────────────────
const MOCK_STATS = {
  activeCrises: 3,
  signalsProcessed: 247,
  actionsTaken: 18,
  avgResponseTime: '4.2 min',
};

const MOCK_CRISES = [
  {
    id: 'crisis-001',
    type: 'flood',
    title: 'Urban Flooding — G-10 Sector',
    titleUrdu: 'شہری سیلاب — جی-10 سیکٹر',
    location: 'G-10 Markaz, Islamabad',
    severity: 'critical' as const,
    confidence: 0.92,
    time: Date.now() - 1800000,
    actionCount: 7,
    signalCount: 15,
    status: 'active' as const,
  },
  {
    id: 'crisis-002',
    type: 'accident',
    title: 'Multi-Vehicle Collision — IJP Road',
    titleUrdu: 'کئی گاڑیوں کا ٹکراؤ — آئی جے پی روڈ',
    location: 'IJP Road, near Faizabad',
    severity: 'high' as const,
    confidence: 0.87,
    time: Date.now() - 3600000,
    actionCount: 4,
    signalCount: 8,
    status: 'active' as const,
  },
  {
    id: 'crisis-003',
    type: 'roadBlock',
    title: 'Road Blockage — Blue Area',
    titleUrdu: 'سڑک بندش — بلیو ایریا',
    location: 'Jinnah Avenue, Blue Area',
    severity: 'medium' as const,
    confidence: 0.78,
    time: Date.now() - 7200000,
    actionCount: 2,
    signalCount: 5,
    status: 'monitoring' as const,
  },
];

const MOCK_SIGNALS = [
  {
    id: 's1',
    source: 'social_media',
    text: 'G-10 mein pani bhar gaya hai, gaariyan phans gayi hain 😰 #IslamabadFloods',
    time: Date.now() - 300000,
    severity: 'high' as const,
  },
  {
    id: 's2',
    source: 'weather',
    text: 'SEVERE WEATHER ALERT: Heavy rainfall warning for Islamabad/Rawalpindi — 87mm expected',
    time: Date.now() - 600000,
    severity: 'critical' as const,
  },
  {
    id: 's3',
    source: 'traffic',
    text: 'Traffic congestion spike detected on IJP Road — 92% congestion level',
    time: Date.now() - 900000,
    severity: 'high' as const,
  },
  {
    id: 's4',
    source: 'user_report',
    text: 'Sadak band hai Faizabad ke paas, bohot zyada jam hai — koi alternate route batao',
    time: Date.now() - 1200000,
    severity: 'medium' as const,
  },
  {
    id: 's5',
    source: 'emergency',
    text: 'Rescue 1122 dispatched Unit 7 to G-10 flooding zone — ETA 8 minutes',
    time: Date.now() - 1500000,
    severity: 'high' as const,
  },
  {
    id: 's6',
    source: 'news',
    text: 'Flash flooding reported in G-10, Islamabad — authorities issue emergency advisory',
    time: Date.now() - 1800000,
    severity: 'medium' as const,
  },
];

const sourceIcons: Record<string, { icon: string; color: string }> = {
  social_media: { icon: 'logo-reddit', color: '#FF4500' },
  weather: { icon: 'rainy', color: '#06B6D4' },
  traffic: { icon: 'car', color: '#F59E0B' },
  user_report: { icon: 'person', color: '#8B5CF6' },
  emergency: { icon: 'medkit', color: '#EF4444' },
  news: { icon: 'newspaper', color: '#3B82F6' },
};

function formatTimeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function DashboardScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [pipelineActive, setPipelineActive] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  const handleRunPipeline = () => {
    setPipelineActive(true);
    setTimeout(() => setPipelineActive(false), 5000);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>AlertIQ</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Crisis Intelligence Command Center
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.surfaceElevated }]}
            onPress={() => router.push('/agent/workflow' as any)}
          >
            <Ionicons name="git-network" size={20} color={colors.primary} />
          </TouchableOpacity>
          <View style={[styles.liveIndicator, { backgroundColor: colors.dangerGlow }]}>
            <View style={[styles.liveDot, { backgroundColor: colors.danger }]} />
            <Text style={[styles.liveText, { color: colors.danger }]}>LIVE</Text>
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
            value={MOCK_STATS.activeCrises.toString()}
            color="#EF4444"
            colors={colors}
          />
          <StatCard
            icon="pulse"
            label="Signals"
            value={MOCK_STATS.signalsProcessed.toString()}
            color="#06B6D4"
            colors={colors}
          />
          <StatCard
            icon="checkmark-circle"
            label="Actions"
            value={MOCK_STATS.actionsTaken.toString()}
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
        <View style={[styles.sourcesBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>DATA SOURCES</Text>
          <View style={styles.sourcesRow}>
            {Object.entries(sourceIcons).map(([key, { icon, color }]) => (
              <View key={key} style={styles.sourceItem}>
                <Ionicons name={icon as any} size={16} color={color} />
                <View style={[styles.sourceStatusDot, { backgroundColor: '#10B981' }]} />
              </View>
            ))}
          </View>
        </View>

        {/* Run Pipeline Button */}
        <TouchableOpacity
          style={[
            styles.pipelineButton,
            {
              backgroundColor: pipelineActive ? colors.primaryGlow : colors.surface,
              borderColor: pipelineActive ? colors.primary : colors.border,
            },
          ]}
          onPress={handleRunPipeline}
          activeOpacity={0.7}
        >
          <View style={styles.pipelineButtonContent}>
            <Ionicons
              name={pipelineActive ? 'sync' : 'play-circle'}
              size={24}
              color={colors.primary}
            />
            <View style={styles.pipelineButtonText}>
              <Text style={[styles.pipelineTitle, { color: colors.textPrimary }]}>
                {pipelineActive ? 'Pipeline Running...' : 'Run Crisis Analysis Pipeline'}
              </Text>
              <Text style={[styles.pipelineSubtitle, { color: colors.textSecondary }]}>
                {pipelineActive
                  ? 'Analyzing signals → Detecting crises → Planning response'
                  : 'Ingest signals, detect crises, and plan coordinated response'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          {pipelineActive && (
            <View style={styles.pipelineStages}>
              {['Ingestion', 'Detection', 'Planning', 'Simulation'].map((stage, i) => (
                <View key={stage} style={styles.pipelineStage}>
                  <View
                    style={[
                      styles.stageDot,
                      {
                        backgroundColor: i < 2 ? '#10B981' : i === 2 ? colors.primary : colors.textMuted,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.stageLabel,
                      { color: i < 2 ? '#10B981' : i === 2 ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {stage}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </TouchableOpacity>

        {/* Active Crises */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Active Crises</Text>
            <TouchableOpacity>
              <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {MOCK_CRISES.map((crisis) => (
            <CrisisCard
              key={crisis.id}
              crisis={crisis}
              colors={colors}
              onPress={() => router.push(`/crisis/${crisis.id}` as any)}
            />
          ))}
        </View>

        {/* Live Signal Feed */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Live Signal Feed</Text>
            <View style={styles.signalBadge}>
              <View style={[styles.signalDot, { backgroundColor: '#10B981' }]} />
              <Text style={[styles.signalCount, { color: colors.textSecondary }]}>
                {MOCK_SIGNALS.length} signals
              </Text>
            </View>
          </View>
          {MOCK_SIGNALS.map((signal) => (
            <SignalItem key={signal.id} signal={signal} colors={colors} />
          ))}
        </View>

        {/* Agent Status Quick View */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Agent Status</Text>
            <TouchableOpacity onPress={() => router.push('/agent/workflow' as any)}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>View Pipeline</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.agentGrid, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {Object.entries(AgentInfo).slice(0, 4).map(([key, agent]) => (
              <View key={key} style={styles.agentItem}>
                <View style={[styles.agentIcon, { backgroundColor: agent.color + '20' }]}>
                  <Ionicons name={agent.icon as any} size={18} color={agent.color} />
                </View>
                <Text style={[styles.agentName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {agent.label}
                </Text>
                <Text style={[styles.agentStatus, { color: '#10B981' }]}>Active</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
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
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.statIconBg, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

function CrisisCard({
  crisis,
  colors,
  onPress,
}: {
  crisis: (typeof MOCK_CRISES)[0];
  colors: any;
  onPress: () => void;
}) {
  const crisisType = CrisisTypes[crisis.type];
  const severityColor = SeverityColors[crisis.severity] || '#6B7280';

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
        <View style={[styles.crisisIconBg, { backgroundColor: severityColor + '20' }]}>
          <Ionicons name={(crisisType?.icon || 'alert-circle') as any} size={20} color={severityColor} />
        </View>
        <View style={styles.crisisInfo}>
          <Text style={[styles.crisisTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {crisis.title}
          </Text>
          <Text style={[styles.crisisLocation, { color: colors.textSecondary }]}>
            <Ionicons name="location" size={12} color={colors.textSecondary} /> {crisis.location}
          </Text>
        </View>
        <View style={[styles.severityPill, { backgroundColor: severityColor + '20' }]}>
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

function SignalItem({ signal, colors }: { signal: (typeof MOCK_SIGNALS)[0]; colors: any }) {
  const source = sourceIcons[signal.source];
  const severityColor = SeverityColors[signal.severity] || '#6B7280';

  return (
    <View style={[styles.signalItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.signalSourceIcon, { backgroundColor: source.color + '15' }]}>
        <Ionicons name={source.icon as any} size={16} color={source.color} />
      </View>
      <View style={styles.signalContent}>
        <Text style={[styles.signalText, { color: colors.textPrimary }]} numberOfLines={2}>
          {signal.text}
        </Text>
        <Text style={[styles.signalTime, { color: colors.textMuted }]}>
          {formatTimeAgo(signal.time)}
        </Text>
      </View>
      <View style={[styles.signalSeverityDot, { backgroundColor: severityColor }]} />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // Sources Bar
  sourcesBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  sourcesRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  sourceItem: {
    position: 'relative',
  },
  sourceStatusDot: {
    position: 'absolute',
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
    textTransform: 'uppercase',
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
    flexDirection: 'row',
    alignItems: 'center',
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  pipelineStage: {
    flexDirection: 'row',
    alignItems: 'center',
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
  // Sections
  section: {
    marginTop: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  crisisIconBg: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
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
    flexDirection: 'row',
    marginTop: Spacing.md,
    gap: Spacing.lg,
  },
  crisisMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  crisisMetricText: {
    fontSize: FontSizes.sm,
  },
  // Signal Feed
  signalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  agentItem: {
    width: '47%',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentName: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    textAlign: 'center',
  },
  agentStatus: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
});
