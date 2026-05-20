/**
 * AgentPipeline — Horizontal pipeline visualization
 * Signal Ingestion → Crisis Detection → Action Planning → Simulation
 * Shows animated progress through agent stages
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  FontSizes,
  FontWeights,
  Spacing,
  BorderRadius,
  Shadows,
} from '@/constants/theme';
import { AgentName, AgentInfo } from '@/constants/crisisTypes';

type StageStatus = 'pending' | 'running' | 'completed' | 'error';

export interface PipelineStage {
  agent: AgentName;
  status: StageStatus;
}

interface AgentPipelineProps {
  stages?: PipelineStage[];
  currentAgent?: AgentName;
  completedAgents?: AgentName[];
  style?: ViewStyle;
}

const PIPELINE_ORDER: AgentName[] = [
  'signal_ingestion',
  'crisis_detection',
  'action_planning',
  'simulation',
];

const StatusIconMap: Record<StageStatus, keyof typeof Ionicons.glyphMap> = {
  pending: 'ellipse-outline',
  running: 'sync',
  completed: 'checkmark-circle',
  error: 'close-circle',
};

function PipelineNode({
  agent,
  status,
  isLast,
}: {
  agent: AgentName;
  status: StageStatus;
  isLast: boolean;
}) {
  const { colors } = useTheme();
  const info = AgentInfo[agent];
  const spin = useSharedValue(0);
  const lineProgress = useSharedValue(0);

  useEffect(() => {
    if (status === 'running') {
      spin.value = withRepeat(
        withTiming(360, { duration: 2000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      spin.value = 0;
    }
  }, [status, spin]);

  useEffect(() => {
    if (status === 'completed') {
      lineProgress.value = withTiming(1, { duration: 500 });
    } else if (status === 'running') {
      lineProgress.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 800 }),
          withTiming(0.3, { duration: 400 })
        ),
        -1,
        false
      );
    } else {
      lineProgress.value = 0;
    }
  }, [status, lineProgress]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${spin.value}deg` }],
  }));

  const lineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(lineProgress.value, [0, 1], [0.2, 1]),
  }));

  const iconColor =
    status === 'completed'
      ? '#10B981'
      : status === 'running'
      ? info.color
      : status === 'error'
      ? '#EF4444'
      : colors.textMuted;

  const bgColor =
    status === 'completed'
      ? '#10B98120'
      : status === 'running'
      ? `${info.color}20`
      : status === 'error'
      ? '#EF444420'
      : `${colors.textMuted}10`;

  return (
    <View style={styles.nodeContainer}>
      <View style={styles.nodeRow}>
        {/* Node */}
        <View
          style={[
            styles.node,
            {
              backgroundColor: bgColor,
              borderColor: iconColor,
              borderWidth: status === 'running' ? 2 : 1,
            },
          ]}
        >
          {status === 'running' ? (
            <Animated.View style={spinStyle}>
              <Ionicons name="sync" size={18} color={iconColor} />
            </Animated.View>
          ) : (
            <Ionicons
              name={
                status === 'completed'
                  ? 'checkmark-circle'
                  : status === 'error'
                  ? 'close-circle'
                  : (info.icon as keyof typeof Ionicons.glyphMap)
              }
              size={18}
              color={iconColor}
            />
          )}
        </View>

        {/* Connector line */}
        {!isLast && (
          <View style={styles.connectorWrap}>
            <View
              style={[styles.connectorBg, { backgroundColor: colors.border }]}
            />
            <Animated.View
              style={[
                styles.connectorFill,
                { backgroundColor: status === 'completed' ? '#10B981' : info.color },
                lineStyle,
              ]}
            />
          </View>
        )}
      </View>

      {/* Label */}
      <Text
        style={[
          styles.label,
          {
            color:
              status === 'running'
                ? info.color
                : status === 'completed'
                ? '#10B981'
                : colors.textMuted,
          },
        ]}
        numberOfLines={2}
      >
        {info.label}
      </Text>

      {/* Status indicator */}
      {status === 'running' && (
        <View style={styles.statusRow}>
          <PulseIndicator color={info.color} size={4} active />
        </View>
      )}
    </View>
  );
}

export function AgentPipeline({
  stages,
  currentAgent,
  completedAgents = [],
  style,
}: AgentPipelineProps) {
  // Build stages from props
  const pipelineStages: PipelineStage[] =
    stages ||
    PIPELINE_ORDER.map((agent) => {
      let status: StageStatus = 'pending';
      if (completedAgents.includes(agent)) status = 'completed';
      else if (agent === currentAgent) status = 'running';
      return { agent, status };
    });

  return (
    <GlassCard style={[styles.container, style]}>
      <Text style={styles.title}>Agent Pipeline</Text>
      <View style={styles.pipeline}>
        {pipelineStages.map((stage, i) => (
          <PipelineNode
            key={stage.agent}
            agent={stage.agent}
            status={stage.status}
            isLast={i === pipelineStages.length - 1}
          />
        ))}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {},
  title: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.lg,
  },
  pipeline: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  nodeContainer: {
    flex: 1,
    alignItems: 'center',
  },
  nodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  node: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorWrap: {
    flex: 1,
    height: 3,
    position: 'relative',
    marginHorizontal: 2,
  },
  connectorBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 3,
    borderRadius: 1.5,
  },
  connectorFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 3,
    borderRadius: 1.5,
  },
  label: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
    marginTop: Spacing.sm,
    maxWidth: 70,
  },
  statusRow: {
    marginTop: Spacing.xs,
    alignItems: 'center',
  },
});
