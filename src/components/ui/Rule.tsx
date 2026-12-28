import { View } from 'react-native';

interface RuleProps {
  strong?: boolean;
  className?: string;
}

export function Rule({ strong = false, className = '' }: RuleProps) {
  return (
    <View
      className={`h-[1px] w-full ${strong ? 'bg-border' : 'bg-hairline'} ${className}`}
    />
  );
}
