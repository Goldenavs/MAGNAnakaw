import { Pressable, Text, View } from 'react-native';

interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentSwitchProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

export function SegmentSwitch<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentSwitchProps<T>) {
  return (
    <View className={`flex-row bg-surface rounded-xl p-1 ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className={`flex-1 py-2 rounded-lg items-center justify-center ${
              active ? 'bg-[#1E2532]' : ''
            }`}
          >
            <Text
              className={`font-sans-medium text-sm ${
                active ? 'text-text-primary' : 'text-text-muted'
              }`}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
