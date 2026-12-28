import type { ReactNode } from 'react';
import {
  Pressable,
  View,
  type Insets,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';

const DETENT_SPRING = {
  damping: 22,
  stiffness: 320,
  mass: 0.65,
} as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface TactilePressableProps {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** Target press-down scale (default 0.985) */
  scaleTo?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  hitSlop?: number | Insets;
}

export function TactilePressable({
  children,
  onPress,
  disabled = false,
  scaleTo = 0.985,
  className = '',
  style,
  accessibilityLabel,
  hitSlop,
}: TactilePressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      onPressIn={() => {
        if (!disabled) {
          scale.set(withSpring(scaleTo, DETENT_SPRING));
        }
      }}
      onPressOut={() => {
        scale.set(withSpring(1, DETENT_SPRING));
      }}
      style={[animatedStyle, style]}
      className={className}
    >
      {children}
    </AnimatedPressable>
  );
}

export interface TactileCardProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Renders as a sunken hardware well instead of a raised matte housing */
  recessed?: boolean;
  /** Removes default p-4 inner padding for edge-to-edge list rows */
  noPadding?: boolean;
  /** Makes the card interactive with a subtle physical spring detent */
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function TactileCard({
  children,
  className = '',
  style,
  recessed = false,
  noPadding = false,
  onPress,
  disabled = false,
  accessibilityLabel,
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

  const baseClassName = `rounded-2xl ${noPadding ? '' : 'p-4'} ${className}`;

  if (onPress) {
    return (
      <TactilePressable
        onPress={onPress}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        scaleTo={0.985}
        style={[surfaceStyle, style]}
        className={baseClassName}
      >
        {children}
      </TactilePressable>
    );
  }

  return (
    <View style={[surfaceStyle, style]} className={baseClassName}>
      {children}
    </View>
  );
}
