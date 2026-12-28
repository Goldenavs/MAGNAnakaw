import { useAcademicStore } from '@/stores/useAcademicStore';
import { DARK_PALETTE, LIGHT_PALETTE, type ThemeMode, type ThemePalette } from './tokens';

export interface UseThemeResult {
  mode: ThemeMode;
  isDark: boolean;
  palette: ThemePalette;
}

export function useTheme(): UseThemeResult {
  const mode = useAcademicStore((s) => s.settings.themeMode);
  const isDark = mode === 'dark';
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  return { mode, isDark, palette };
}
