import { type Href, Tabs, usePathname, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, Calendar, Gauge, Plus, SlidersHorizontal } from 'lucide-react-native';
import { colors } from '@/theme/tokens';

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

function CalmTabBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      className="bg-bg px-4 pt-3 flex-row items-center gap-1"
    >
      {TAB_META.map((tab) => {
        const focused = (tab.match as readonly string[]).includes(pathname);
        const Icon = tab.Icon;

        return (
          <Pressable
            key={tab.name}
            onPress={() => {
              if (!focused) {
                router.navigate(tab.href);
              }
            }}
            className="flex-1 py-1.5 items-center justify-center active:opacity-70"
          >
            <Icon
              size={20}
              strokeWidth={1.75}
              color={focused ? colors.accent : colors.textDim}
            />
            <Text
              className={`font-sans-medium text-[11px] mt-1 ${
                focused ? 'text-accent' : 'text-text-dim'
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}

      <Pressable
        onPress={() => router.push('/quick-log' as Href)}
        accessibilityLabel="Quick Log"
        className="w-11 h-11 ml-1 rounded-xl bg-accent items-center justify-center active:opacity-80"
      >
        <Plus size={20} strokeWidth={2.25} color={colors.background} />
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => <CalmTabBar />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="grades" />
      <Tabs.Screen name="review" />
      <Tabs.Screen name="radar" />
    </Tabs>
  );
}
