import '@/global.css';

import { Platform } from 'react-native';

import { type AreaColor } from '@/lib/types';

export const Colors = {
  light: {
    text: '#1a1f27',
    textSecondary: '#5b6573',
    background: '#f5f6f8',
    surface: '#ffffff',
    surfaceAlt: '#eef0f3',
    border: '#d5d9e0',
    codeBackground: '#f0f2f5',
    accent: '#15803d',
    onAccent: '#ffffff',
    variable: '#b45309',
    danger: '#c02626',
    okBackground: 'rgba(21, 128, 61, 0.12)',
    badBackground: 'rgba(192, 38, 38, 0.10)',
  },
  dark: {
    text: '#e6e9ee',
    textSecondary: '#98a2b0',
    background: '#0e1116',
    surface: '#161b22',
    surfaceAlt: '#1d232c',
    border: '#2b323c',
    codeBackground: '#0a0d11',
    accent: '#4ade80',
    onAccent: '#052e14',
    variable: '#fbbf24',
    danger: '#f87171',
    okBackground: 'rgba(74, 222, 128, 0.14)',
    badBackground: 'rgba(248, 113, 113, 0.14)',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof ThemeColors;

/** Color de texto y símbolo de cada área, en cada tema. */
export const AreaTones: Record<'light' | 'dark', Record<AreaColor, string>> = {
  light: {
    green: '#15803d',
    blue: '#1d4ed8',
    amber: '#b45309',
    purple: '#7e22ce',
    teal: '#0f766e',
    pink: '#be185d',
    red: '#b91c1c',
    gray: '#4b5563',
  },
  dark: {
    green: '#4ade80',
    blue: '#60a5fa',
    amber: '#fbbf24',
    purple: '#c084fc',
    teal: '#2dd4bf',
    pink: '#f472b6',
    red: '#f87171',
    gray: '#9ca3af',
  },
};

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', mono: 'ui-monospace' },
  web: { sans: 'var(--font-display)', mono: 'var(--font-mono)' },
  default: { sans: 'normal', mono: 'monospace' },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { sm: 6, md: 10, lg: 14, pill: 999 } as const;

export const MaxContentWidth = 800;
