/**
 * LiveFeed — Real-time scrollable feed of incoming signals
 * Auto-scrolls when new items arrive, premium command center design
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, ViewStyle, FlatList, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeInLeft,
  Layout,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { PulseIndicator } from '@/components/ui/PulseIndicator';
import {
  SeverityColors,
  SeverityLevel,
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface FeedSignal {
  id: string;
  source: string;
  sourceIcon: keyof typeof Ionicons.glyphMap;
  sourceColor: string;
  text: string;
  timeAgo: string;
  severity: SeverityLevel;
  read?: boolean;
}

interface LiveFeedProps {
  signals: FeedSignal[];
  onPressSignal?: (signal: FeedSignal) => void;
  maxItems?: number;
  style?: ViewStyle;
  header?: React.ReactNode;
}

function FeedItem({
  signal,
  onPress,
}: {
  signal: FeedSignal;
  onPress?: (signal: FeedSignal) => void;
}) {
  const { colors } = useTheme();
  const severityColor = SeverityColors[signal.severity];

  return (
    <Animated.View entering={FadeInLeft.duration(300)} layout={Layout.springify()}>
      <Pressable
        onPress={() => onPress?.(signal)}
        style={({ pressed }) => [
          styles.feedItem,
          {
            backgroundColor: pressed
              ? colors.surfaceElevated
              : signal.read
              ? 'transparent'
              : `${colors.primary}08`,
            borderLeftColor: severityColor,
          },
        ]}
      >
        {/* Source icon */}
        <View
          style={[
            styles.sourceIcon,
            { backgroundColor: `${signal.sourceColor}20` },
          ]}
        >
          <Ionicons
            name={signal.sourceIcon}
            size={16}
            color={signal.sourceColor}
          />
        </View>

        {/* Content */}
        <View style={styles.feedContent}>
          <View style={styles.feedHeader}>
            <Text style={[styles.source, { color: colors.textSecondary }]}>
              {signal.source}
            </Text>
            <Text
              style={[
                styles.time,
                { color: colors.textMuted, fontFamily: Fonts.mono },
              ]}
            >
              {signal.timeAgo}
            </Text>
          </View>
          <Text
            style={[styles.feedText, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {signal.text}
          </Text>
        </View>

        {/* Severity dot */}
        <View style={styles.severityDot}>
          <PulseIndicator
            color={severityColor}
            size={6}
            active={signal.severity === 'critical' || signal.severity === 'extreme'}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function LiveFeed({
  signals,
  onPressSignal,
  maxItems = 50,
  style,
  header,
}: LiveFeedProps) {
  const { colors } = useTheme();
  const listRef = useRef<FlatList<FeedSignal>>(null);
  const displaySignals = signals.slice(0, maxItems);

  // Auto-scroll to top when new items arrive
  useEffect(() => {
    if (displaySignals.length > 0 && listRef.current) {
      listRef.current.scrollToOffset({ offset: 0, animated: true });
    }
  }, [displaySignals.length]);

  const renderItem = useCallback(
    ({ item }: { item: FeedSignal }) => (
      <FeedItem signal={item} onPress={onPressSignal} />
    ),
    [onPressSignal]
  );

  const keyExtractor = useCallback((item: FeedSignal) => item.id, []);

  return (
    <View style={[styles.container, style]}>
      {header || (
        <View style={styles.header}>
          <PulseIndicator color={colors.success} size={6} active />
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Live Signal Feed
          </Text>
          <Text style={[styles.headerCount, { color: colors.textMuted }]}>
            {displaySignals.length} signals
          </Text>
        </View>
      )}

      <FlatList
        ref={listRef}
        data={displaySignals}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.borderLight }]} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    flex: 1,
  },
  headerCount: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
  },
  listContent: {
    paddingBottom: Spacing.lg,
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderLeftWidth: 3,
  },
  sourceIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedContent: {
    flex: 1,
    marginHorizontal: Spacing.md,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  source: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  time: {
    fontSize: FontSizes.xs,
  },
  feedText: {
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
  severityDot: {
    marginLeft: Spacing.sm,
  },
  separator: {
    height: 1,
    marginLeft: 60,
  },
});
