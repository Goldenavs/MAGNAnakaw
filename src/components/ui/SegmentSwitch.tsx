import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';

const THUMB_SPRING = {
  damping: 22,
  stiffness: 280,
  mass: 0.7,
} as const;

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentSwitchProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

export function SegmentSwitch<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentSwitchProps<T>) {
  const { isDark, palette } = useTheme();
  const [innerWidth, setInnerWidth] = useState(0);
  const hasMeasuredRef = useRef(false);

  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const segmentWidth = options.length > 0 ? innerWidth / options.length : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const targetX = activeIndex * segmentWidth;
    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true;
      translateX.value = targetX;
    } else {
      translateX.value = withSpring(targetX, THUMB_SPRING);
    }
  }, [activeIndex, segmentWidth, translateX]);

  const handleInnerLayout = (e: LayoutChangeEvent) => {
    const nextWidth = e.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== innerWidth) {
      setInnerWidth(nextWidth);
    }
  };

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      style={{
        backgroundColor: palette.well,
        borderWidth: 1,
        borderColor: palette.border,
      }}
      className={`rounded-xl p-1 ${className}`}
    >
      <View onLayout={handleInnerLayout} className="flex-row relative">
        {segmentWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: segmentWidth,
                borderRadius: 8,
                backgroundColor: isDark ? palette.elevated : palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                borderTopColor: palette.specular,
                ...(isDark
                  ? {}
                  : {
                      shadowColor: '#141619',
                      shadowOpacity: 0.07,
                      shadowRadius: 4,
                      shadowOffset: { width: 0, height: 1 },
                      elevation: 1,
                    }),
              },
              thumbAnimatedStyle,
            ]}
          />
        ) : null}

        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              className="flex-1 py-2 rounded-lg items-center justify-center"
            >
              <Text
                style={{ color: active ? palette.textPrimary : palette.textMuted }}
                className="font-sans-medium text-sm"
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
