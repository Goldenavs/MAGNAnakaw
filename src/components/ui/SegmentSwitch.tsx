import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentSwitchProps<T extends string> {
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
  const { isDark, palette } = useTheme();

  return (
    <View
      style={{
        backgroundColor: palette.well,
        borderWidth: 1,
        borderColor: palette.border,
      }}
      className={`flex-row rounded-xl p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={
              active
                ? {
                    backgroundColor: isDark ? palette.elevated : palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderTopColor: palette.specular,
                    ...(isDark
                      ? {}
                      : {
                          shadowColor: '#141619',
                          shadowOpacity: 0.07,
                          shadowRadius: 4,
                          shadowOffset: { width: 0, height: 1 },
                          elevation: 1,
                        }),
                  }
                : { borderWidth: 1, borderColor: 'transparent' }
            }
            className="flex-1 py-2 rounded-lg items-center justify-center"
          >
            <Text
              style={{ color: active ? palette.textPrimary : palette.textMuted }}
              className="font-sans-medium text-sm"
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
