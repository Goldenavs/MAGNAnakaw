/**
 * MAGNAnakaw OLED Dark Design Tokens (SRS §2.3)
 */
export const colors = {
  background: '#0B0D10',
  surface: '#14181F',
  elevated: '#1C222B',
  accent: '#FF6B00',
  accentSecondary: '#FF9E44',
  border: '#262E3A',
  textPrimary: '#F4F6F8',
  textMuted: '#8E9AAB',
  onTrack: '#22C55E',
  bufferZone: '#F59E0B',
  atRisk: '#EF4444',
} as const;

export const fonts = {
  headingBold: 'SpaceGrotesk_700Bold',
  headingSemiBold: 'SpaceGrotesk_600SemiBold',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  monoRegular: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;
