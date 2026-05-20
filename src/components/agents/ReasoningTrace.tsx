/**
 * ReasoningTrace — Expandable accordion showing agent's reasoning steps
 * Each step shows number, title, description, and collapsible data
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, ViewStyle, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface ReasoningStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  timestamp: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  status?: 'completed' | 'running' | 'error';
}

export interface AgentTrace {
  agentName: string;
  agentColor: string;
  steps: ReasoningStep[];
  totalDuration?: string;
}

interface ReasoningTraceProps {
  trace: AgentTrace;
  style?: ViewStyle;
}

function TraceStep({ step, agentColor }: { step: ReasoningStep; agentColor: string }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const rotation = useSharedValue(0);

  const toggleExpand = () => {
    setExpanded(!expanded);
    rotation.value = withTiming(expanded ? 0 : 90, { duration: 200 });
  };

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotation.value}deg` }],
  }));

  const statusColor =
    step.status === 'completed'
      ? '#10B981'
      : step.status === 'error'
      ? '#EF4444'
      : agentColor;

  const hasData = step.input || step.output;

  return (
    <View style={styles.stepContainer}>
      {/* Step header */}
      <Pressable onPress={hasData ? toggleExpand : undefined} style={styles.stepHeader}>
        {/* Step number */}
        <View style={[styles.stepNumber, { backgroundColor: `${statusColor}20`, borderColor: statusColor }]}>
          <Text style={[styles.stepNumberText, { color: statusColor }]}>
            {step.stepNumber}
          </Text>
        </View>

        {/* Step content */}
        <View style={styles.stepContent}>
          <View style={styles.stepTitleRow}>
            <Text style={[styles.stepTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {step.title}
            </Text>
            <Text style={[styles.stepTime, { color: colors.textMuted }]}>
              {step.timestamp}
            </Text>
          </View>
          <Text style={[styles.stepDesc, { color: colors.textSecondary }]} numberOfLines={expanded ? undefined : 2}>
            {step.description}
          </Text>
        </View>

        {/* Expand chevron */}
        {hasData && (
          <Animated.View style={chevronStyle}>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Animated.View>
        )}
      </Pressable>

      {/* Expanded data */}
      {expanded && hasData && (
        <View style={[styles.dataContainer, { borderColor: colors.border }]}>
          {step.input && (
            <View style={styles.dataBlock}>
              <Text style={[styles.dataLabel, { color: agentColor }]}>INPUT</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Text style={[styles.dataJson, { color: colors.textSecondary }]}>
                  {JSON.stringify(step.input, null, 2)}
                </Text>
              </ScrollView>
            </View>
          )}
          {step.output && (
            <View style={styles.dataBlock}>
              <Text style={[styles.dataLabel, { color: '#10B981' }]}>OUTPUT</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Text style={[styles.dataJson, { color: colors.textSecondary }]}>
                  {JSON.stringify(step.output, null, 2)}
                </Text>
              </ScrollView>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

export function ReasoningTrace({ trace, style }: ReasoningTraceProps) {
  const { colors } = useTheme();

  return (
    <GlassCard style={style}>
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.agentDot, { backgroundColor: trace.agentColor }]} />
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {trace.agentName} — Reasoning Trace
        </Text>
        {trace.totalDuration && (
          <Text style={[styles.duration, { color: colors.textMuted }]}>
            {trace.totalDuration}
          </Text>
        )}
      </View>

      {/* Steps */}
      {trace.steps.map((step, i) => (
        <React.Fragment key={step.id}>
          <TraceStep step={step} agentColor={trace.agentColor} />
          {i < trace.steps.length - 1 && (
            <View style={[styles.stepConnector, { backgroundColor: colors.border }]} />
          )}
        </React.Fragment>
      ))}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  agentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    flex: 1,
  },
  duration: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
  },
  stepContainer: {
    marginBottom: Spacing.xs,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    fontFamily: Fonts.mono,
  },
  stepContent: {
    flex: 1,
  },
  stepTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  stepTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    flex: 1,
  },
  stepTime: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    marginLeft: Spacing.sm,
  },
  stepDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
  stepConnector: {
    width: 2,
    height: 16,
    marginLeft: 13,
    borderRadius: 1,
  },
  dataContainer: {
    marginLeft: 40,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
  },
  dataBlock: {
    padding: Spacing.md,
  },
  dataLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  dataJson: {
    fontSize: FontSizes.sm,
    fontFamily: Fonts.mono,
    lineHeight: 18,
  },
});
