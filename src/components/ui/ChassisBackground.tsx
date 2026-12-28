import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';

const PRIMARY_CONTOURS = [
  'M -40 42 C 55 12, 135 96, 235 58 C 315 28, 365 78, 440 48',
  'M -40 94 C 70 52, 145 148, 255 104 C 335 72, 375 126, 440 96',
  'M -40 154 C 85 112, 148 206, 268 158 C 344 128, 384 176, 440 148',
  'M -40 278 C 60 232, 152 332, 248 274 C 324 228, 378 286, 440 256',
  'M -40 338 C 72 290, 156 392, 262 332 C 336 290, 382 344, 440 314',
  'M -40 402 C 88 358, 162 454, 276 396 C 348 360, 390 408, 440 382',
  'M -40 524 C 52 476, 144 576, 244 518 C 320 474, 374 532, 440 502',
  'M -40 584 C 68 536, 154 638, 258 578 C 332 536, 382 590, 440 562',
  'M -40 648 C 84 602, 164 698, 274 640 C 346 602, 388 652, 440 624',
  'M -40 766 C 58 720, 148 814, 246 758 C 322 714, 376 772, 440 742',
  'M -40 826 C 74 780, 158 866, 264 814 C 338 778, 384 826, 440 802',
  'M 218 -20 C 266 48, 326 42, 398 -10',
  'M -30 456 C 42 422, 108 492, 186 456 C 268 418, 344 474, 440 440',
] as const;

const ACCENT_CONTOURS = [
  'M -40 216 C 78 168, 150 268, 256 216 C 334 178, 380 232, 440 202',
  'M -40 462 C 62 418, 156 516, 254 458 C 330 414, 378 468, 440 438',
  'M -40 706 C 74 662, 156 756, 260 698 C 336 656, 382 710, 440 682',
] as const;

interface TopographicLayerProps {
  isDark: boolean;
}

const TopographicLayer = memo(function TopographicLayer({
  isDark,
}: TopographicLayerProps) {
  const primaryStroke = isDark ? '#FFFFFF' : '#141619';
  const primaryOpacity = isDark ? 0.11 : 0.1;
  const accentOpacity = isDark ? 0.16 : 0.18;

  return (
    <View
      pointerEvents="none"
      renderToHardwareTextureAndroid
      shouldRasterizeIOS
      style={StyleSheet.absoluteFill}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 860"
        preserveAspectRatio="xMidYMid slice"
      >
        {PRIMARY_CONTOURS.map((d, idx) => (
          <Path
            key={`p-${idx}`}
            d={d}
            fill="none"
            stroke={primaryStroke}
            strokeOpacity={primaryOpacity}
            strokeWidth={1.25}
          />
        ))}
        {ACCENT_CONTOURS.map((d, idx) => (
          <Path
            key={`a-${idx}`}
            d={d}
            fill="none"
            stroke="#FF6B00"
            strokeOpacity={accentOpacity}
            strokeWidth={1.25}
          />
        ))}
      </Svg>
    </View>
  );
});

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

  return (
    <View
      style={[{ flex: 1, backgroundColor: palette.background }, style]}
      className={className}
    >
      <TopographicLayer isDark={isDark} />
      {children}
    </View>
  );
}
