/**
 * AgentChatBubble — Chat-like bubble for agent-to-agent communication
 * Different colors per agent, shows name, message, timestamp
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

interface AgentChatBubbleProps {
  agentName: string;
  agentColor?: string;
  agentIcon?: keyof typeof Ionicons.glyphMap;
  message: string;
  timestamp: string;
  isIncoming?: boolean;
  style?: ViewStyle;
}

export function AgentChatBubble({
  agentName,
  agentColor = '#3B82F6',
  agentIcon = 'hardware-chip-outline',
  message,
  timestamp,
  isIncoming = true,
  style,
}: AgentChatBubbleProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        isIncoming ? styles.incoming : styles.outgoing,
        style,
      ]}
    >
      {/* Agent avatar */}
      {isIncoming && (
        <View style={[styles.avatar, { backgroundColor: `${agentColor}20` }]}>
          <Ionicons name={agentIcon} size={16} color={agentColor} />
        </View>
      )}

      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isIncoming
              ? colors.surfaceElevated
              : `${agentColor}20`,
            borderColor: isIncoming
              ? colors.border
              : `${agentColor}40`,
          },
          isIncoming ? styles.bubbleIncoming : styles.bubbleOutgoing,
        ]}
      >
        {/* Agent name */}
        <Text style={[styles.agentName, { color: agentColor }]}>
          {agentName}
        </Text>

        {/* Message */}
        <Text style={[styles.message, { color: colors.textPrimary }]}>
          {message}
        </Text>

        {/* Timestamp */}
        <Text style={[styles.timestamp, { color: colors.textMuted }]}>
          {timestamp}
        </Text>
      </View>

      {/* Outgoing avatar */}
      {!isIncoming && (
        <View style={[styles.avatar, { backgroundColor: `${agentColor}20` }]}>
          <Ionicons name={agentIcon} size={16} color={agentColor} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.sm,
  },
  incoming: {
    justifyContent: 'flex-start',
  },
  outgoing: {
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubble: {
    maxWidth: '75%',
    borderWidth: 1,
    padding: Spacing.md,
  },
  bubbleIncoming: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.lg,
    borderBottomRightRadius: BorderRadius.lg,
  },
  bubbleOutgoing: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: BorderRadius.lg,
    borderBottomRightRadius: BorderRadius.lg,
  },
  agentName: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  message: {
    fontSize: FontSizes.md,
    lineHeight: 20,
  },
  timestamp: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
});
