export const LightColors = {
  primary: '#006948',
  primaryContainer: '#7ff3be',
  secondary: '#a43337',
  secondaryContainer: '#ffc3c0',
  surface: '#f5f7f9',
  surfaceContainerLow: '#eef1f3',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerHigh: '#dde1e3',
  onSurface: '#2c2f31',
  onSurfaceVariant: '#6b7074',
  outlineVariant: '#abadaf',
  white: '#ffffff',
  black: '#1a1a1a',
  incomeGreen: '#006948',
  expenseRed: '#a43337',
  glassBg: 'rgba(255, 255, 255, 0.75)',
  glassBorder: 'rgba(171, 173, 175, 0.15)',
  primaryTint: 'rgba(0, 105, 72, 0.08)',
  primaryTintLight: 'rgba(0, 105, 72, 0.06)',
  gradient: {
    start: '#006948',
    end: '#7ff3be',
  },
};

export const DarkColors: typeof LightColors = {
  primary: '#7ff3be',
  primaryContainer: '#004d34',
  secondary: '#ff8a80',
  secondaryContainer: '#5c1a1c',
  surface: '#121416',
  surfaceContainerLow: '#1e2022',
  surfaceContainerLowest: '#0e0f10',
  surfaceContainerHigh: '#2a2d2f',
  onSurface: '#e2e4e6',
  onSurfaceVariant: '#9ea2a6',
  outlineVariant: '#44474a',
  white: '#1a1c1e',
  black: '#e2e4e6',
  incomeGreen: '#7ff3be',
  expenseRed: '#ff8a80',
  glassBg: 'rgba(30, 32, 34, 0.8)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',
  primaryTint: 'rgba(127, 243, 190, 0.12)',
  primaryTintLight: 'rgba(127, 243, 190, 0.06)',
  gradient: {
    start: '#006948',
    end: '#7ff3be',
  },
};

export type ThemeColors = typeof LightColors;

export function getColors(mode: 'light' | 'dark'): ThemeColors {
  return mode === 'dark' ? DarkColors : LightColors;
}

// Keep backward compat
export const Colors = LightColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  xxxl: 28,
  display: 36,
};
