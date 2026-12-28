import { View } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export interface RuleProps {
  strong?: boolean;
  className?: string;
}

export function Rule({ strong = false, className = '' }: RuleProps) {
  const { palette } = useTheme();

  return (
    <View
      style={{ backgroundColor: strong ? palette.border : palette.hairline }}
      className={`h-[1px] w-full ${className}`}
    />
  );
}
