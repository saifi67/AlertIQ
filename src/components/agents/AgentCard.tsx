/**
 * AgentCard — Card showing individual agent status and activity
 * Displays agent info, current task, last decision, processing time
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';
import { AgentName, AgentInfo } from '@/constants/crisisTypes';

type AgentStatus = 'idle' | 'processing' | 'completed' | 'error';

interface AgentCardProps {
  agent: AgentName;
  status: AgentStatus;
  currentTask?: string;
  lastDecision?: string;
  processingTime?: string;
  style?: ViewStyle;
  onPress?: () => void;
}

const StatusConfig: Record<AgentStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  idle: { label: 'Idle', color: '#6B7280', icon: 'pause-circle-outline' },
  processing: { label: 'Processing', color: '#3B82F6', icon: 'sync' },
  completed: { label: 'Completed', color: '#10B981', icon: 'checkmark-circle' },
  error: { label: 'Error', color: '#EF4444', icon: 'alert-circle' },
};

export function AgentCard({
  agent,
  status,
  currentTask,
  lastDecision,
  processingTime,
  style,
  onPress,
}: AgentCardProps) {
  const { colors } = useTheme();
  const info = AgentInfo[agent];
  const statusConfig = StatusConfig[status];

  return (
    <GlassCard
      onPress={onPress}
      glowColor={status === 'processing' ? info.color : undefined}
      accentBorder={status === 'processing'}
      style={style}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.agentIcon, { backgroundColor: `${info.color}20` }]}>
          <Ionicons
            name={info.icon as keyof typeof Ionicons.glyphMap}
            size={20}
            color={info.color}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.agentName, { color: colors.textPrimary }]}>
            {info.label}
          </Text>
          <Text style={[styles.agentDesc, { color: colors.textMuted }]} numberOfLines={1}>
            {info.description}
          </Text>
        </View>
      </View>

      {/* Status badge */}
      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: `${statusConfig.color}15`,
              borderColor: `${statusConfig.color}40`,
            },
          ]}
        >
          {status === 'processing' ? (
            <PulseIndicator color={statusConfig.color} size={5} active />
          ) : (
            <Ionicons name={statusConfig.icon} size={12} color={statusConfig.color} />
          )}
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
        {processingTime && (
          <Text style={[styles.processingTime, { color: colors.textMuted }]}>
            {processingTime}
          </Text>
        )}
      </View>

      {/* Current task */}
      {currentTask && (
        <View style={[styles.infoBlock, { borderLeftColor: info.color }]}>
          <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
            CURRENT TASK
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {currentTask}
          </Text>
        </View>
      )}

      {/* Last decision */}
      {lastDecision && (
        <View style={[styles.infoBlock, { borderLeftColor: colors.success }]}>
          <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
            LAST DECISION
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {lastDecision}
          </Text>
        </View>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  agentName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  agentDesc: {
    fontSize: FontSizes.xs,
    marginTop: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  processingTime: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
  },
  infoBlock: {
    borderLeftWidth: 2,
    paddingLeft: Spacing.md,
    marginTop: Spacing.sm,
  },
  infoLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  infoText: {
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
});
