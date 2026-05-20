/**
 * ComparisonChart — Grouped bar chart comparing Without CIRO vs With CIRO
 * Uses react-native-svg for rendering bars
 */

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  Easing,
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

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface ChartDataPoint {
  label: string;
  beforeValue: number;
  afterValue: number;
}

interface ComparisonChartProps {
  data?: ChartDataPoint[];
  title?: string;
  beforeLabel?: string;
  afterLabel?: string;
  maxValue?: number;
  style?: ViewStyle;
}

const DEFAULT_DATA: ChartDataPoint[] = [
  { label: 'Response\nTime', beforeValue: 28, afterValue: 8 },
  { label: 'Congestion', beforeValue: 87, afterValue: 34 },
  { label: 'Casualties\nRisk', beforeValue: 65, afterValue: 15 },
  { label: 'Alert\nSpeed', beforeValue: 20, afterValue: 95 },
];

function AnimatedBar({
  x,
  y,
  width,
  height,
  fill,
  delay,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  delay: number;
}) {
  const animHeight = useSharedValue(0);
  const animY = useSharedValue(y + height);

  useEffect(() => {
    animHeight.value = withDelay(
      delay,
      withTiming(height, { duration: 800, easing: Easing.out(Easing.cubic) })
    );
    animY.value = withDelay(
      delay,
      withTiming(y, { duration: 800, easing: Easing.out(Easing.cubic) })
    );
  }, [height, y, delay, animHeight, animY]);

  const animatedProps = useAnimatedProps(() => ({
    height: animHeight.value,
    y: animY.value,
  }));

  return (
    <AnimatedRect
      x={x}
      width={width}
      fill={fill}
      rx={3}
      ry={3}
      animatedProps={animatedProps}
    />
  );
}

export function ComparisonChart({
  data = DEFAULT_DATA,
  title = 'Impact Comparison',
  beforeLabel = 'Without CIRO',
  afterLabel = 'With CIRO',
  maxValue: maxValueProp,
  style,
}: ComparisonChartProps) {
  const { colors } = useTheme();

  const CHART_WIDTH = 320;
  const CHART_HEIGHT = 200;
  const PADDING_LEFT = 30;
  const PADDING_RIGHT = 10;
  const PADDING_TOP = 10;
  const PADDING_BOTTOM = 50;
  const BAR_GROUP_GAP = 16;
  const BAR_GAP = 4;

  const maxValue =
    maxValueProp ||
    Math.ceil(
      Math.max(...data.flatMap((d) => [d.beforeValue, d.afterValue])) * 1.15
    );

  const availableWidth = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
  const groupWidth = (availableWidth - BAR_GROUP_GAP * (data.length - 1)) / data.length;
  const barWidth = (groupWidth - BAR_GAP) / 2;
  const chartArea = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  const getBarHeight = (value: number) => (value / maxValue) * chartArea;
  const getBarY = (value: number) => PADDING_TOP + chartArea - getBarHeight(value);

  const beforeColor = '#EF4444';
  const afterColor = '#10B981';

  // Grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <GlassCard style={style}>
      {/* Title */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: beforeColor }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            {beforeLabel}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: afterColor }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            {afterLabel}
          </Text>
        </View>
      </View>

      {/* Chart */}
      <View style={styles.chartContainer}>
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
          {/* Grid lines */}
          {gridLines.map((fraction, i) => {
            const y = PADDING_TOP + chartArea * (1 - fraction);
            return (
              <React.Fragment key={i}>
                <Line
                  x1={PADDING_LEFT}
                  x2={CHART_WIDTH - PADDING_RIGHT}
                  y1={y}
                  y2={y}
                  stroke={colors.border}
                  strokeWidth={0.5}
                  strokeDasharray="4,4"
                />
                <SvgText
                  x={PADDING_LEFT - 5}
                  y={y + 4}
                  textAnchor="end"
                  fill={colors.textMuted}
                  fontSize={9}
                  fontFamily={Fonts.mono}
                >
                  {Math.round(maxValue * fraction)}
                </SvgText>
              </React.Fragment>
            );
          })}

          {/* Bars */}
          {data.map((item, i) => {
            const groupX = PADDING_LEFT + i * (groupWidth + BAR_GROUP_GAP);

            return (
              <React.Fragment key={i}>
                {/* Before bar */}
                <AnimatedBar
                  x={groupX}
                  y={getBarY(item.beforeValue)}
                  width={barWidth}
                  height={getBarHeight(item.beforeValue)}
                  fill={beforeColor}
                  delay={i * 100}
                />
                {/* After bar */}
                <AnimatedBar
                  x={groupX + barWidth + BAR_GAP}
                  y={getBarY(item.afterValue)}
                  width={barWidth}
                  height={getBarHeight(item.afterValue)}
                  fill={afterColor}
                  delay={i * 100 + 200}
                />

                {/* Label */}
                <SvgText
                  x={groupX + groupWidth / 2}
                  y={CHART_HEIGHT - PADDING_BOTTOM + 16}
                  textAnchor="middle"
                  fill={colors.textSecondary}
                  fontSize={9}
                  fontWeight="500"
                >
                  {item.label.split('\n').map((line, li) => (
                    <SvgText key={li} x={groupX + groupWidth / 2} dy={li === 0 ? 0 : 12}>
                      {line}
                    </SvgText>
                  ))}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.md,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.xl,
    marginBottom: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  chartContainer: {
    alignItems: 'center',
  },
});
