import { View } from 'react-native';
import { colors } from '@/theme/tokens';

interface VernierMeterProps {
  remaining: number;
  total: number;
  tone?: 'accent' | 'on-track' | 'at-risk';
}

export function VernierMeter({ remaining, total, tone = 'accent' }: VernierMeterProps) {
  const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const fillColor =
    tone === 'on-track'
      ? colors.onTrack
      : tone === 'at-risk'
        ? colors.atRisk
        : colors.accent;

  return (
    <View className="h-1.5 w-full rounded-full bg-elevated overflow-hidden">
      <View
        style={{
          width: `${ratio * 100}%`,
          backgroundColor: fillColor,
        }}
        className="h-full rounded-full"
      />
    </View>
  );
}
