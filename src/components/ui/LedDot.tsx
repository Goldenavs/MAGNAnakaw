import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';

export interface LedDotProps {
  /** LED color; defaults to Signal Orange palette.accent */
  color?: string;
  /** Inner LED core diameter in px (default 6) */
  size?: number;
  /** Render translucent 2x outer halo ring at 20% opacity (default true) */
  halo?: boolean;
  /** Gently pulses the outer halo opacity (0.15 <-> 0.40) */
  pulse?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function LedDot({
  color,
  size = 6,
  halo = true,
  pulse = false,
  className = '',
  style,
}: LedDotProps) {
  const { palette } = useTheme();
  const dotColor = color ?? palette.accent;
  const haloSize = halo ? size * 2 : size;
  const haloOpacity = useSharedValue(pulse ? 0.15 : 0.2);

  useEffect(() => {
    if (halo && pulse) {
      haloOpacity.value = 0.15;
      haloOpacity.value = withRepeat(
        withTiming(0.4, {
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      );
    } else {
      cancelAnimation(haloOpacity);
      haloOpacity.value = 0.2;
    }

    return () => {
      cancelAnimation(haloOpacity);
    };
  }, [halo, pulse, haloOpacity]);

  const haloAnimatedStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
  }));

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
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: haloSize,
              height: haloSize,
              borderRadius: haloSize / 2,
              backgroundColor: dotColor,
            },
            haloAnimatedStyle,
          ]}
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
