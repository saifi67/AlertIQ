/**
 * AlertIQ Design System — CIRO Command Center Theme
 * Dark-first premium design with emergency color accents
 */

import { Platform } from 'react-native';

// ─── Color Palette ────────────────────────────────────────────────
export const Colors = {
  dark: {
    background: '#0A0E1A',
    surface: '#111827',
    surfaceElevated: '#1F2937',
    surfaceGlass: 'rgba(17, 24, 39, 0.75)',
    border: '#374151',
    borderLight: 'rgba(255,255,255,0.06)',
    textPrimary: '#F9FAFB',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    textInverse: '#0A0E1A',

    // Accent Colors
    primary: '#3B82F6',
    primaryDark: '#1D4ED8',
    primaryGlow: 'rgba(59,130,246,0.15)',
    accent: '#8B5CF6',
    accentGlow: 'rgba(139,92,246,0.15)',

    // Status Colors
    success: '#10B981',
    successGlow: 'rgba(16,185,129,0.15)',
    warning: '#F59E0B',
    warningGlow: 'rgba(245,158,11,0.15)',
    danger: '#EF4444',
    dangerGlow: 'rgba(239,68,68,0.15)',
    critical: '#DC2626',
    info: '#06B6D4',
    infoGlow: 'rgba(6,182,212,0.15)',

    // Tab Bar
    tabBar: '#0F1522',
    tabBarBorder: '#1F2937',
    tabActive: '#3B82F6',
    tabInactive: '#6B7280',
  },
  light: {
    background: '#F3F4F6',
    surface: '#FFFFFF',
    surfaceElevated: '#F9FAFB',
    surfaceGlass: 'rgba(255, 255, 255, 0.85)',
    border: '#E5E7EB',
    borderLight: 'rgba(0,0,0,0.06)',
    textPrimary: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    textInverse: '#F9FAFB',

    primary: '#2563EB',
    primaryDark: '#1D4ED8',
    primaryGlow: 'rgba(37,99,235,0.1)',
    accent: '#7C3AED',
    accentGlow: 'rgba(124,58,237,0.1)',

    success: '#059669',
    successGlow: 'rgba(5,150,105,0.1)',
    warning: '#D97706',
    warningGlow: 'rgba(217,119,6,0.1)',
    danger: '#DC2626',
    dangerGlow: 'rgba(220,38,38,0.1)',
    critical: '#B91C1C',
    info: '#0891B2',
    infoGlow: 'rgba(8,145,178,0.1)',

    tabBar: '#FFFFFF',
    tabBarBorder: '#E5E7EB',
    tabActive: '#2563EB',
    tabInactive: '#9CA3AF',
  },
} as const;

// ─── Severity Scale ───────────────────────────────────────────────
export const SeverityColors = {
  info: '#06B6D4',
  low: '#10B981',
  medium: '#F59E0B',
  high: '#F97316',
  critical: '#EF4444',
  extreme: '#9333EA',
} as const;

export const SeverityLabels = {
  info: 'Info',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
  extreme: 'Extreme',
} as const;

export type SeverityLevel = keyof typeof SeverityColors;
export type ThemeMode = 'dark' | 'light';
export type ThemeColors = Record<keyof typeof Colors.dark, string>;
// ─── Typography ───────────────────────────────────────────────────
export const FontSizes = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  hero: 28,
  display: 34,
} as const;

export const FontWeights = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    mono: 'Menlo',
  },
  android: {
    sans: 'Roboto',
    mono: 'monospace',
  },
  default: {
    sans: 'System',
    mono: 'monospace',
  },
})!;

// ─── Spacing & Layout ────────────────────────────────────────────
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  round: 999,
} as const;

// ─── Shadows ──────────────────────────────────────────────────────
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  }),
} as const;

// ─── Layout Constants ─────────────────────────────────────────────
export const BottomTabInset = Platform.select({ ios: 34, android: 0 }) ?? 0;
export const MaxContentWidth = 800;
export const TabBarHeight = Platform.select({ ios: 85, android: 65 }) ?? 65;

// ─── Gradients ────────────────────────────────────────────────────
export const Gradients = {
  primary: ['#3B82F6', '#1D4ED8'] as const,
  accent: ['#8B5CF6', '#6D28D9'] as const,
  danger: ['#EF4444', '#DC2626'] as const,
  success: ['#10B981', '#059669'] as const,
  warning: ['#F59E0B', '#D97706'] as const,
  dark: ['#0A0E1A', '#111827'] as const,
  darkCard: ['#111827', '#1F2937'] as const,
  hero: ['#3B82F6', '#8B5CF6'] as const,
} as const;

// ─── Map Constants ────────────────────────────────────────────────
export const MapDefaults = {
  // Islamabad/Rawalpindi center
  initialRegion: {
    latitude: 33.6844,
    longitude: 73.0479,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  },
  // Key locations in Islamabad
  landmarks: {
    g10: { latitude: 33.6690, longitude: 73.0169, name: 'G-10' },
    f8: { latitude: 33.7010, longitude: 73.0340, name: 'F-8' },
    blueArea: { latitude: 33.7294, longitude: 73.0931, name: 'Blue Area' },
    saddar: { latitude: 33.5961, longitude: 73.0478, name: 'Saddar, Rawalpindi' },
    faisalMosque: { latitude: 33.7296, longitude: 73.0372, name: 'Faisal Mosque' },
    i8: { latitude: 33.6634, longitude: 73.0785, name: 'I-8' },
    e11: { latitude: 33.6852, longitude: 73.0003, name: 'E-11' },
  },
} as const;
