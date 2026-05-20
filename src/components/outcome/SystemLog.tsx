/**
 * SystemLog — Scrollable monospace log view
 * Terminal-style log display with color-coded entries
 */

import React, { useRef, useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle, FlatList } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import {
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

type LogLevel = 'info' | 'warn' | 'error' | 'success' | 'debug';

export interface LogEntry {
  id: string;
  timestamp: string;
  agent: string;
  message: string;
  level: LogLevel;
}

interface SystemLogProps {
  logs: LogEntry[];
  maxHeight?: number;
  autoScroll?: boolean;
  style?: ViewStyle;
}

const LogLevelColors: Record<LogLevel, string> = {
  info: '#3B82F6',
  warn: '#F59E0B',
  error: '#EF4444',
  success: '#10B981',
  debug: '#6B7280',
};

const LogLevelLabels: Record<LogLevel, string> = {
  info: 'INFO',
  warn: 'WARN',
  error: 'ERR!',
  success: ' OK ',
  debug: 'DBUG',
};

export function SystemLog({
  logs,
  maxHeight = 400,
  autoScroll = true,
  style,
}: SystemLogProps) {
  const { colors } = useTheme();
  const listRef = useRef<FlatList<LogEntry>>(null);

  useEffect(() => {
    if (autoScroll && logs.length > 0 && listRef.current) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [logs.length, autoScroll]);

  const renderLogEntry = ({ item }: { item: LogEntry }) => {
    const levelColor = LogLevelColors[item.level];
    const levelLabel = LogLevelLabels[item.level];

    return (
      <View style={styles.logEntry}>
        {/* Timestamp */}
        <Text style={[styles.timestamp, { color: colors.textMuted }]}>
          [{item.timestamp}]
        </Text>

        {/* Level badge */}
        <Text style={[styles.level, { color: levelColor }]}>
          [{levelLabel}]
        </Text>

        {/* Agent */}
        <Text style={[styles.agent, { color: '#8B5CF6' }]}>
          [{item.agent}]
        </Text>

        {/* Message */}
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {item.message}
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: '#0D1117', borderColor: colors.border, maxHeight },
        style,
      ]}
    >
      {/* Terminal header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerDots}>
          <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
          <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
          <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
        </View>
        <Text style={[styles.headerTitle, { color: colors.textMuted }]}>
          system.log — CIRO Runtime
        </Text>
      </View>

      {/* Log entries */}
      <FlatList
        ref={listRef}
        data={logs}
        renderItem={renderLogEntry}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.logContent}
      />

      {/* Bottom status bar */}
      <View style={[styles.statusBar, { borderTopColor: colors.border }]}>
        <Text style={[styles.statusText, { color: colors.textMuted }]}>
          {logs.length} entries
        </Text>
        <Text style={[styles.statusText, { color: colors.textMuted }]}>
          ● LIVE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerDots: {
    flexDirection: 'row',
    gap: 6,
    marginRight: Spacing.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerTitle: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    fontWeight: FontWeights.medium,
  },
  logContent: {
    padding: Spacing.md,
  },
  logEntry: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 2,
  },
  timestamp: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    marginRight: 4,
  },
  level: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    fontWeight: FontWeights.bold,
    marginRight: 4,
  },
  agent: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    fontWeight: FontWeights.medium,
    marginRight: 4,
  },
  message: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    flex: 1,
    lineHeight: 16,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderTopWidth: 1,
  },
  statusText: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
  },
});
