import { View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

const SEGMENT_COUNT = 20;
const SEGMENTS = Array.from({ length: SEGMENT_COUNT }, (_, i) => i);

export interface VernierMeterProps {
  remaining: number;
  total: number;
  tone?: 'accent' | 'on-track' | 'at-risk';
}

export function VernierMeter({ remaining, total, tone = 'accent' }: VernierMeterProps) {
  const { isDark, palette } = useTheme();
  const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const rawLit = Math.round(ratio * SEGMENT_COUNT);
  const litCount = ratio > 0 && rawLit === 0 ? 1 : rawLit;

  const fillColor =
    tone === 'on-track'
      ? palette.onTrack
      : tone === 'at-risk'
        ? palette.atRisk
        : palette.accent;

  const unlitColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(20,22,25,0.08)';

  return (
    <View
      style={{
        backgroundColor: palette.well,
        borderWidth: 1,
        borderColor: palette.border,
        borderRadius: 6,
        padding: 3,
        flexDirection: 'row',
        gap: 2,
      }}
    >
      {SEGMENTS.map((idx) => {
        const isLit = idx < litCount;
        return (
          <View
            key={idx}
            style={{
              flex: 1,
              height: 8,
              borderRadius: 2,
              backgroundColor: isLit ? fillColor : unlitColor,
            }}
          />
        );
      })}
    </View>
  );
}
