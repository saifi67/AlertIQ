/**
 * useTheme hook — provides current theme colors based on system color scheme
 */

import { useColorScheme } from 'react-native';
import { Colors, ThemeColors, ThemeMode } from '@/constants/theme';

interface ThemeResult {
  colors: ThemeColors;
  mode: ThemeMode;
  isDark: boolean;
}

export function useTheme(): ThemeResult {
  const colorScheme = useColorScheme();
  // Default to dark for the command-center aesthetic
  const mode: ThemeMode = colorScheme === 'light' ? 'light' : 'dark';
  
  return {
    colors: Colors[mode],
    mode,
    isDark: mode === 'dark',
  };
}
