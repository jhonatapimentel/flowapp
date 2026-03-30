import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { useThemeColors } from '../hooks/useThemeColors';
import { FontSize } from '../constants/theme';

interface DonutChartProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerSub?: string;
}

export default function DonutChart({
  percentage,
  size = 140,
  strokeWidth = 12,
  centerLabel,
  centerSub,
}: DonutChartProps) {
  const colors = useThemeColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const usedPercent = 100 - Math.max(0, Math.min(100, percentage));
  const usedStroke = circumference * (usedPercent / 100);
  const remainStroke = circumference - usedStroke;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="grad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.gradient.start} />
            <Stop offset="1" stopColor={colors.gradient.end} />
          </SvgGradient>
        </Defs>
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={colors.surfaceContainerLow} strokeWidth={strokeWidth} fill="none"
        />
        {usedPercent > 0 && (
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke={colors.expenseRed} strokeWidth={strokeWidth} fill="none"
            strokeDasharray={`${usedStroke} ${circumference}`} strokeDashoffset={0}
            strokeLinecap="round"
            rotation={-90 + (percentage / 100) * 360}
            origin={`${size / 2}, ${size / 2}`} opacity={0.85}
          />
        )}
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke="url(#grad)" strokeWidth={strokeWidth} fill="none"
          strokeDasharray={`${remainStroke} ${circumference}`} strokeDashoffset={0}
          strokeLinecap="round" rotation={-90} origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.centerLabel}>
        <Text style={[styles.percentText, { color: colors.onSurface }]}>{percentage}%</Text>
        {centerSub && <Text style={[styles.subText, { color: colors.onSurfaceVariant }]}>{centerSub}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  centerLabel: { position: 'absolute', alignItems: 'center' },
  percentText: { fontSize: FontSize.xxl + 2, fontWeight: '800' },
  subText: { fontSize: FontSize.xs, marginTop: 2 },
});
