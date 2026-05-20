/**
 * TimelineView — Vertical timeline with dots and connecting lines
 * Shows chronological progression of crisis events
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import {
  FontSizes,
  FontWeights,
  Fonts,
  BorderRadius,
  Spacing,
  SeverityColors,
} from '@/constants/theme';
import { PulseIndicator } from './PulseIndicator';

type TimelineStatus = 'completed' | 'active' | 'pending' | 'error';

export interface TimelineEvent {
  id: string;
  time: string;
  title: string;
  description?: string;
  status: TimelineStatus;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface TimelineViewProps {
  events: TimelineEvent[];
  style?: ViewStyle;
}

const StatusColors: Record<TimelineStatus, string> = {
  completed: '#10B981',
  active: '#3B82F6',
  pending: '#6B7280',
  error: '#EF4444',
};

const StatusIcons: Record<TimelineStatus, keyof typeof Ionicons.glyphMap> = {
  completed: 'checkmark-circle',
  active: 'ellipse',
  pending: 'ellipse-outline',
  error: 'close-circle',
};

export function TimelineView({ events, style }: TimelineViewProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {events.map((event, index) => {
        const isLast = index === events.length - 1;
        const color = StatusColors[event.status];
        const icon = event.icon || StatusIcons[event.status];

        return (
          <View key={event.id} style={styles.eventRow}>
            {/* Timeline column */}
            <View style={styles.timelineCol}>
              {event.status === 'active' ? (
                <PulseIndicator color={color} size={10} active />
              ) : (
                <View style={styles.iconWrap}>
                  <Ionicons name={icon} size={20} color={color} />
                </View>
              )}
              {!isLast && (
                <View
                  style={[
                    styles.connector,
                    {
                      backgroundColor:
                        event.status === 'completed'
                          ? `${color}60`
                          : colors.border,
                    },
                  ]}
                />
              )}
            </View>

            {/* Content column */}
            <View style={[styles.contentCol, !isLast && styles.contentMargin]}>
              <Text
                style={[
                  styles.time,
                  {
                    color: colors.textMuted,
                    fontFamily: Fonts.mono,
                  },
                ]}
              >
                {event.time}
              </Text>
              <Text
                style={[
                  styles.title,
                  { color: colors.textPrimary },
                  event.status === 'active' && { color },
                ]}
              >
                {event.title}
              </Text>
              {event.description && (
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                  {event.description}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingLeft: Spacing.xs,
  },
  eventRow: {
    flexDirection: 'row',
  },
  timelineCol: {
    width: 36,
    alignItems: 'center',
  },
  iconWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 20,
    borderRadius: 1,
  },
  contentCol: {
    flex: 1,
    paddingLeft: Spacing.md,
    paddingTop: Spacing.xs,
  },
  contentMargin: {
    paddingBottom: Spacing.xl,
  },
  time: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  description: {
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
});
