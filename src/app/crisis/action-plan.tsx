/**
 * Action Plan Screen — Coordinated Response Plan View
 */

import React from 'react';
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
} from '@/constants/theme';
import { useCrisisStore } from '@/store/crisisStore';
import type { ActionPlan } from '@/services/agents/types';

const ACTION_PLAN = {
  crisisId: 'crisis-001',
  crisisTitle: 'Urban Flooding — G-10 Sector',
  generatedAt: Date.now() - 300000,
  generatedBy: 'Action Planning Agent (Gemini 3.5 Flash)',
  totalActions: 7,
  actions: [
    {
      id: 'a1',
      category: 'Traffic Rerouting',
      icon: 'git-branch',
      color: '#3B82F6',
      priority: 'high' as const,
      actions: [
        { title: 'Close G-10/1 to G-10/4 access roads', status: 'executed' },
        { title: 'Redirect G-10 → F-8 via Margalla Road', status: 'executed' },
        { title: 'Redirect G-10 → E-11 via Street 89', status: 'executed' },
        { title: 'Update Google Maps with road closures', status: 'pending' },
      ],
    },
    {
      id: 'a2',
      category: 'Emergency Dispatch',
      icon: 'medkit',
      color: '#EF4444',
      priority: 'critical' as const,
      actions: [
        { title: 'Dispatch Rescue 1122 Unit 7 (Water Rescue)', status: 'executed' },
        { title: 'Dispatch Rescue 1122 Unit 12 (Road Clearing)', status: 'executed' },
        { title: 'Standby Ambulance Service Unit 3', status: 'executed' },
      ],
    },
    {
      id: 'a3',
      category: 'Public Alerts',
      icon: 'megaphone',
      color: '#F59E0B',
      priority: 'high' as const,
      actions: [
        { title: 'SMS alert to 15,000 users in 3km radius', status: 'executed' },
        { title: 'Push notification with Urdu translation', status: 'executed' },
        { title: 'Social media advisory post', status: 'pending' },
      ],
    },
    {
      id: 'a4',
      category: 'Resource Allocation',
      icon: 'construct',
      color: '#10B981',
      priority: 'medium' as const,
      actions: [
        { title: 'Deploy 3 water pumps to low-lying areas', status: 'pending' },
        { title: 'Coordinate with CDA for drainage support', status: 'pending' },
      ],
    },
  ],
};

const priorityColors: Record<string, string> = {
  critical: '#EF4444',
  high: '#F97316',
  medium: '#F59E0B',
  low: '#10B981',
};

const statusIcons: Record<string, { icon: string; color: string }> = {
  executed: { icon: 'checkmark-circle', color: '#10B981' },
  pending: { icon: 'time', color: '#F59E0B' },
  failed: { icon: 'close-circle', color: '#EF4444' },
};

export default function ActionPlanScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { crisisId } = useLocalSearchParams();

  const activeCrises = useCrisisStore((state) => state.activeCrises);
  const actionPlans = useCrisisStore((state) => state.actionPlans);

  const targetCrisis = activeCrises.find((c) => c.id === crisisId) || activeCrises[0];
  const targetPlan = targetCrisis ? actionPlans[targetCrisis.id] : null;

  let displayPlan = ACTION_PLAN;

  if (targetCrisis && targetPlan) {
    const categoryGroups: Record<string, { id: string; category: string; icon: string; color: string; priority: string; actions: Array<{ title: string; status: string }> }> = {};

    targetPlan.actions.forEach((action, index) => {
      const catKey = action.category || 'resource_allocation';
      if (!categoryGroups[catKey]) {
        categoryGroups[catKey] = {
          id: `cat-${catKey}-${index}`,
          category: catKey.replace('_', ' ').toUpperCase(),
          icon: catKey === 'traffic_rerouting' ? 'git-branch' : catKey === 'emergency_dispatch' ? 'medkit' : catKey === 'public_alert' ? 'megaphone' : 'construct',
          color: catKey === 'traffic_rerouting' ? '#3B82F6' : catKey === 'emergency_dispatch' ? '#EF4444' : catKey === 'public_alert' ? '#F59E0B' : '#10B981',
          priority: action.priority,
          actions: [],
        };
      }
      categoryGroups[catKey].actions.push({
        title: action.title,
        status: action.status || 'pending',
      });
    });

    displayPlan = {
      crisisId: targetCrisis.id,
      crisisTitle: targetCrisis.title,
      generatedAt: Date.parse(targetPlan.createdAt) || Date.now(),
      generatedBy: 'Action Planning Agent (Gemini 3.5 Flash)',
      totalActions: targetPlan.actions.length,
      actions: Object.values(categoryGroups) as any,
    };
  }

  const executedCount = displayPlan.actions.reduce(
    (acc, cat) => acc + cat.actions.filter((a) => a.status === 'executed').length,
    0,
  );
  const totalCount = displayPlan.actions.reduce(
    (acc, cat) => acc + cat.actions.length,
    0,
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Coordinated Response Plan</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            {displayPlan.crisisTitle}
          </Text>
          <View style={styles.headerMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="sparkles" size={14} color="#F59E0B" />
              <Text style={[styles.metaText, { color: colors.textMuted }]}>
                {displayPlan.generatedBy}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="checkmark-circle" size={14} color="#10B981" />
              <Text style={[styles.metaText, { color: '#10B981' }]}>
                {executedCount}/{totalCount} executed
              </Text>
            </View>
          </View>
          {/* Progress */}
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
            <View
              style={[styles.progressFill, {
                width: `${totalCount > 0 ? (executedCount / totalCount) * 100 : 0}%`,
                backgroundColor: '#10B981',
              }]}
            />
          </View>
        </View>

        {/* Action Categories */}
        {displayPlan.actions.map((category) => (
          <View
            key={category.id}
            style={[styles.categoryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.categoryHeader}>
              <View style={[styles.categoryIcon, { backgroundColor: category.color + '15' }]}>
                <Ionicons name={category.icon as any} size={22} color={category.color} />
              </View>
              <View style={styles.categoryInfo}>
                <Text style={[styles.categoryTitle, { color: colors.textPrimary }]}>
                  {category.category}
                </Text>
                <Text style={[styles.categoryCount, { color: colors.textMuted }]}>
                  {category.actions.length} actions
                </Text>
              </View>
              <View style={[styles.priorityPill, { backgroundColor: (priorityColors[category.priority] || '#6B7280') + '20' }]}>
                <Text style={[styles.priorityText, { color: priorityColors[category.priority] || '#6B7280' }]}>
                  {category.priority.toUpperCase()}
                </Text>
              </View>
            </View>
            <View style={styles.actionsList}>
              {category.actions.map((action, i) => {
                const statusInfo = statusIcons[action.status] || statusIcons.pending;
                return (
                  <View
                    key={i}
                    style={[styles.actionItem, { borderBottomColor: i < category.actions.length - 1 ? colors.border : 'transparent' }]}
                  >
                    <Ionicons name={statusInfo.icon as any} size={18} color={statusInfo.color} />
                    <Text style={[styles.actionText, { color: colors.textPrimary }]}>{action.title}</Text>
                    <Text style={[styles.actionStatusText, { color: statusInfo.color }]}>
                      {action.status}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        {/* Simulate Button */}
        <TouchableOpacity
          style={[styles.simulateButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/crisis/simulation?crisisId=${displayPlan.crisisId}` as any)}
        >
          <Ionicons name="play-circle" size={22} color="#fff" />
          <Text style={styles.simulateButtonText}>Run Simulation</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    gap: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  headerSubtitle: {
    fontSize: FontSizes.md,
  },
  headerMeta: {
    gap: Spacing.xs,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  metaText: {
    fontSize: FontSizes.sm,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Categories
  categoryCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfo: { flex: 1 },
  categoryTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  categoryCount: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  priorityPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
  },
  priorityText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  actionsList: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  actionText: {
    flex: 1,
    fontSize: FontSizes.md,
  },
  actionStatusText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    textTransform: 'uppercase',
  },
  // Simulate Button
  simulateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  simulateButtonText: {
    color: '#fff',
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
});
