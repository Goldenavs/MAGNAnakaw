import { type Href, Tabs, usePathname, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, Calendar, Gauge, Plus, SlidersHorizontal } from 'lucide-react-native';
import { LedDot } from '@/components/ui/LedDot';
import { TactilePressable } from '@/components/ui/TactileCard';
import { useTheme } from '@/theme/useTheme';

const TAB_META = [
  {
    name: 'index',
    label: 'Home',
    href: '/' as Href,
    match: ['/', '/index'],
    Icon: Gauge,
  },
  {
    name: 'grades',
    label: 'Grades',
    href: '/(tabs)/grades' as Href,
    match: ['/grades'],
    Icon: SlidersHorizontal,
  },
  {
    name: 'review',
    label: 'Review',
    href: '/(tabs)/review' as Href,
    match: ['/review'],
    Icon: BookOpen,
  },
  {
    name: 'radar',
    label: 'Radar',
    href: '/(tabs)/radar' as Href,
    match: ['/radar'],
    Icon: Calendar,
  },
] as const;

function HardwareInstrumentRail() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { isDark, palette } = useTheme();

  return (
    <View
      style={{
        paddingBottom: Math.max(insets.bottom, 12),
        backgroundColor: palette.background,
        borderTopWidth: 1,
        borderTopColor: palette.hairline,
      }}
      className="px-4 pt-2.5 flex-row items-center gap-1"
    >
      {TAB_META.map((tab) => {
        const focused = (tab.match as readonly string[]).includes(pathname);
        const Icon = tab.Icon;

        return (
          <TactilePressable
            key={tab.name}
            scaleTo={0.94}
            onPress={() => {
              if (!focused) {
                router.navigate(tab.href);
              }
            }}
            className="flex-1 py-1 items-center justify-center"
          >
            <Icon
              size={20}
              strokeWidth={1.75}
              color={focused ? palette.accent : palette.textDim}
            />
            <Text
              style={{ color: focused ? palette.textPrimary : palette.textDim }}
              className="font-sans-medium text-[11px] mt-1"
            >
              {tab.label}
            </Text>
            <View className="mt-1 h-2 items-center justify-center">
              {focused ? <LedDot color={palette.accent} size={4} halo /> : null}
            </View>
          </TactilePressable>
        );
      })}

      <TactilePressable
        scaleTo={0.92}
        onPress={() => router.push('/quick-log' as Href)}
        accessibilityLabel="Quick Log"
        style={{
          backgroundColor: palette.accent,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(0,0,0,0.35)' : 'rgba(180,68,0,0.25)',
          borderTopColor: 'rgba(255,255,255,0.28)',
          ...(isDark
            ? {}
            : {
                shadowColor: '#FF6B00',
                shadowOpacity: 0.28,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 3,
              }),
        }}
        className="w-11 h-11 ml-1 rounded-xl items-center justify-center"
      >
        <Plus size={20} strokeWidth={2.25} color={palette.onAccent} />
      </TactilePressable>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade' }}
      tabBar={() => <HardwareInstrumentRail />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="grades" />
      <Tabs.Screen name="review" />
      <Tabs.Screen name="radar" />
    </Tabs>
  );
}
