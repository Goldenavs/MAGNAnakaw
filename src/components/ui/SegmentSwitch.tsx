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
    <View className={`flex-row border-b border-border ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className="flex-1 py-3 items-center justify-center relative"
          >
            <Text
              className={`font-mono-medium text-xs tracking-wider uppercase ${
                active ? 'text-text-primary' : 'text-text-muted'
              }`}
            >
              {opt.label}
            </Text>
            {active ? (
              <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
