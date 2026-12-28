import { AreaTones, Colors, type ThemeColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { type AreaColor } from '@/lib/types';

export function useTheme(): ThemeColors {
  return Colors[useColorScheme() === 'light' ? 'light' : 'dark'];
}

/** Tonos de las áreas para el tema actual. */
export function useAreaTones(): Record<AreaColor, string> {
  return AreaTones[useColorScheme() === 'light' ? 'light' : 'dark'];
}
