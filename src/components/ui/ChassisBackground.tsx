import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';

export interface ChassisBackgroundProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function ChassisBackground({
  children,
  className = '',
  style,
}: ChassisBackgroundProps) {
  const { isDark, palette } = useTheme();
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const dotPatternId = `chassis-dots-${safeId}`;
  const sheenGradId = `chassis-sheen-${safeId}`;

  return (
    <View
      style={[{ flex: 1, backgroundColor: palette.background }, style]}
      className={className}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern
              id={dotPatternId}
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <Circle
                cx="8"
                cy="8"
                r="0.85"
                fill={isDark ? '#FFFFFF' : '#141619'}
                fillOpacity={0.055}
              />
            </Pattern>
            <RadialGradient
              id={sheenGradId}
              cx="50%"
              cy="0%"
              rx="75%"
              ry="45%"
              fx="50%"
              fy="0%"
            >
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={isDark ? 0.04 : 0.45} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${dotPatternId})`} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${sheenGradId})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}
