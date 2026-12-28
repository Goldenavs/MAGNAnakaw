import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

interface ScreenHeaderProps {
  title: string;
  right?: ReactNode;
}

export function ScreenHeader({ title, right }: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-6 pt-5 pb-3">
      <Text className="font-sans-bold text-2xl text-text-primary tracking-tight">
        {title}
      </Text>
      {right ? <View className="flex-row items-center gap-3">{right}</View> : null}
    </View>
  );
}
