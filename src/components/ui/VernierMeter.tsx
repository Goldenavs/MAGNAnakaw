import { Text, View } from 'react-native';
import { colors } from '@/theme/tokens';

interface VernierMeterProps {
  remaining: number;
  total: number;
  tone?: 'accent' | 'on-track' | 'at-risk';
}

const TICKS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5];

export function VernierMeter({ remaining, total, tone = 'accent' }: VernierMeterProps) {
  const ratio = Math.max(0, Math.min(1, remaining / total));
  const fillColor =
    tone === 'on-track'
      ? colors.onTrack
      : tone === 'at-risk'
        ? colors.atRisk
        : colors.accent;

  return (
    <View className="gap-2">
      <View className="h-5 bg-surface border border-border justify-center relative overflow-hidden">
        <View
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: fillColor,
            opacity: 0.22,
          }}
          className="absolute top-0 bottom-0 left-0"
        />
        <View
          style={{
            left: `${ratio * 100}%`,
            backgroundColor: fillColor,
          }}
          className="absolute top-0 bottom-0 w-[2px]"
        />
        <View className="flex-row justify-between px-1">
          {TICKS.map((tick, idx) => (
            <View
              key={tick}
              className={`w-[1px] ${idx % 2 === 0 ? 'h-3 bg-border' : 'h-1.5 bg-hairline'}`}
            />
          ))}
        </View>
      </View>

      <View className="flex-row justify-between">
        <Text className="font-mono text-[10px] text-text-dim">0.00</Text>
        <Text className="font-mono text-[10px] text-text-dim">1.50</Text>
        <Text className="font-mono text-[10px] text-text-dim">3.00</Text>
        <Text className="font-mono text-[10px] text-text-dim">
          {total.toFixed(2)} MAX
        </Text>
      </View>
    </View>
  );
}
