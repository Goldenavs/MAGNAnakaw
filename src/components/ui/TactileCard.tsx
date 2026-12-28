import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export interface TactileCardProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Renders as a sunken hardware well instead of a raised matte housing */
  recessed?: boolean;
  /** Removes default p-4 inner padding for edge-to-edge list rows */
  noPadding?: boolean;
}

export function TactileCard({
  children,
  className = '',
  style,
  recessed = false,
  noPadding = false,
}: TactileCardProps) {
  const { isDark, palette } = useTheme();

  const surfaceStyle: ViewStyle = recessed
    ? {
        backgroundColor: palette.well,
        borderWidth: 1,
        borderColor: palette.border,
      }
    : {
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.border,
        borderTopColor: palette.specular,
        ...(isDark
          ? {}
          : {
              shadowColor: '#141619',
              shadowOpacity: 0.06,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 2,
            }),
      };

  return (
    <View
      style={[surfaceStyle, style]}
      className={`rounded-2xl ${noPadding ? '' : 'p-4'} ${className}`}
    >
      {children}
    </View>
  );
}
