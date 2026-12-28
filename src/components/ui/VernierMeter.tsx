import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';

const SEGMENT_COUNT = 20;
const SEGMENTS = Array.from({ length: SEGMENT_COUNT }, (_, i) => i);

export interface VernierMeterProps {
  remaining: number;
  total: number;
  tone?: 'accent' | 'on-track' | 'at-risk';
}

interface MeterSegmentProps {
  isLit: boolean;
  fillColor: string;
  unlitColor: string;
}

function MeterSegment({ isLit, fillColor, unlitColor }: MeterSegmentProps) {
  const progress = useSharedValue(isLit ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(isLit ? 1 : 0, { duration: 220 });
  }, [isLit, progress]);

  const litStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleY: 0.85 + 0.15 * progress.value }],
  }));

  return (
    <View
      style={{
        flex: 1,
        height: 8,
        borderRadius: 2,
        backgroundColor: unlitColor,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 2,
            backgroundColor: fillColor,
          },
          litStyle,
        ]}
      />
    </View>
  );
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
      {SEGMENTS.map((idx) => (
        <MeterSegment
          key={idx}
          isLit={idx < litCount}
          fillColor={fillColor}
          unlitColor={unlitColor}
        />
      ))}
    </View>
  );
}
