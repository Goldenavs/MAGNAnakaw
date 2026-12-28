/**
 * MAGNAnakaw — Tactile Hardware Minimalism ("Braun × Teenage Engineering × Nothing")
 * Dual-theme design tokens: Dark ("Anodized Obsidian") & Light ("Braun Warm Ceramic")
 */

export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  /** Chassis background */
  background: string;
  /** Raised matte housing (TactileCard) */
  surface: string;
  /** Secondary raised control / active thumb */
  elevated: string;
  /** Recessed hardware well / slot / track */
  well: string;
  /** 1px top light-catch specular edge */
  specular: string;
  /** Subtle housing perimeter seam */
  border: string;
  /** Structural 1px divider rule */
  hairline: string;
  /** Signal Orange LED focal point & primary keycap */
  accent: string;
  /** Warm secondary accent */
  accentSecondary: string;
  /** High-contrast ink on Signal Orange keycap */
  onAccent: string;
  /** Primary ink */
  textPrimary: string;
  /** Secondary muted ink */
  textMuted: string;
  /** Tertiary dim ink */
  textDim: string;
  /** Status LED: on-track */
  onTrack: string;
  /** Status LED: buffer / caution */
  bufferZone: string;
  /** Status LED: at-risk / critical */
  atRisk: string;
}

export const DARK_PALETTE: ThemePalette = {
  background: '#0A0C0F',
  surface: '#141820',
  elevated: '#1C222E',
  well: '#0E1117',
  specular: 'rgba(255,255,255,0.09)',
  border: 'rgba(255,255,255,0.05)',
  hairline: '#1B202A',
  accent: '#FF6B00',
  accentSecondary: '#FF9E44',
  onAccent: '#FFFFFF',
  textPrimary: '#F4F6F8',
  textMuted: '#7E8A9D',
  textDim: '#4D5768',
  onTrack: '#22C55E',
  bufferZone: '#F59E0B',
  atRisk: '#EF4444',
};

export const LIGHT_PALETTE: ThemePalette = {
  background: '#F2F0EA',
  surface: '#FAF9F5',
  elevated: '#FFFFFF',
  well: '#E7E4DA',
  specular: 'rgba(255,255,255,0.85)',
  border: '#E3DFD3',
  hairline: '#DDD8CA',
  accent: '#FF6B00',
  accentSecondary: '#E55A00',
  onAccent: '#FFFFFF',
  textPrimary: '#141619',
  textMuted: '#646A74',
  textDim: '#949AA4',
  onTrack: '#16A34A',
  bufferZone: '#D97706',
  atRisk: '#DC2626',
};

/** Backwards-compatible alias to DARK_PALETTE */
export const colors = DARK_PALETTE;

export const fonts = {
  display: 'Syne_700Bold',
  displayHeavy: 'Syne_800ExtraBold',
  body: 'BricolageGrotesque_400Regular',
  bodyMedium: 'BricolageGrotesque_500Medium',
  bodySemiBold: 'BricolageGrotesque_600SemiBold',
  bodyBold: 'BricolageGrotesque_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemiBold: 'IBMPlexMono_600SemiBold',
  monoBold: 'IBMPlexMono_700Bold',
} as const;
