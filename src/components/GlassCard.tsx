import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useThemeColors } from '../hooks/useThemeColors';
import { BorderRadius, Spacing } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export default function GlassCard({ children, style }: GlassCardProps) {
  const colors = useThemeColors();
  return (
    <View style={[{
      backgroundColor: colors.glassBg,
      borderRadius: BorderRadius.xl,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    }, style]}>
      {children}
    </View>
  );
}
