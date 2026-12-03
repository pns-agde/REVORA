export const Colors = {
  background: '#0A0C10',
  surface: '#12151C',
  surfaceLight: '#1C212B',
  border: '#2A3140',
  text: '#F2F4F8',
  textMuted: '#8B93A7',
  accent: '#FF4D2E',        // signature red-orange (racing)
  accentDim: '#C33A22',
  redline: '#FF3B30',
  primary: '#2E9DFF',
  success: '#34C77B',
  warning: '#F5A623',
  error: '#FF3B30',
  neutral100: '#F2F4F8',
  neutral300: '#B9C0CF',
  neutral500: '#6E7787',
  neutral700: '#2A3140',
  neutral800: '#1C212B',
  neutral900: '#0A0C10',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  full: 999,
} as const;
