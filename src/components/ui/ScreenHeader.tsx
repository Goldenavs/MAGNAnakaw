import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export interface ScreenHeaderProps {
  title: string;
  right?: ReactNode;
}

export function ScreenHeader({ title, right }: ScreenHeaderProps) {
  const { palette } = useTheme();

  return (
    <View className="flex-row items-center justify-between px-6 pt-5 pb-3">
      <Text
        style={{ color: palette.textPrimary }}
        className="font-sans-bold text-2xl tracking-tight"
      >
        {title}
      </Text>
      {right ? <View className="flex-row items-center gap-3">{right}</View> : null}
    </View>
  );
}
