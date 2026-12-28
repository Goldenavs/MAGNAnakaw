import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export interface LedDotProps {
  /** LED color; defaults to Signal Orange palette.accent */
  color?: string;
  /** Inner LED core diameter in px (default 6) */
  size?: number;
  /** Render translucent 2x outer halo ring at 20% opacity (default true) */
  halo?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function LedDot({
  color,
  size = 6,
  halo = true,
  className = '',
  style,
}: LedDotProps) {
  const { palette } = useTheme();
  const dotColor = color ?? palette.accent;
  const haloSize = halo ? size * 2 : size;

  return (
    <View
      style={[
        {
          width: haloSize,
          height: haloSize,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
      className={className}
    >
      {halo ? (
        <View
          style={{
            position: 'absolute',
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
            backgroundColor: dotColor,
            opacity: 0.2,
          }}
        />
      ) : null}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: dotColor,
        }}
      />
    </View>
  );
}
