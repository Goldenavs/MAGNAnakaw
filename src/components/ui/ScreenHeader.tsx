import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Rule } from './Rule';

interface ScreenHeaderProps {
  title: string;
  right?: ReactNode;
}

export function ScreenHeader({ title, right }: ScreenHeaderProps) {
  return (
    <View>
      <View className="flex-row items-center justify-between px-5 pt-4 pb-3">
        <Text className="font-display text-2xl text-text-primary tracking-tight">
          {title}
        </Text>
        {right ? <View className="flex-row items-center gap-3">{right}</View> : null}
      </View>
      <Rule strong />
    </View>
  );
}
