import { Tabs, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, Calendar, Gauge, Plus, SlidersHorizontal } from 'lucide-react-native';
import { colors } from '@/theme/tokens';

const TAB_META = [
  { name: 'index', label: 'Index', Icon: Gauge },
  { name: 'grades', label: 'Grades', Icon: SlidersHorizontal },
  { name: 'review', label: 'Review', Icon: BookOpen },
  { name: 'radar', label: 'Radar', Icon: Calendar },
] as const;

interface InstrumentTabBarProps {
  state: {
    index: number;
    routes: readonly { name: string }[];
  };
  navigation: {
    navigate: (name: string) => void;
  };
}

function InstrumentTabBar({ state, navigation }: InstrumentTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      className="bg-bg border-t border-border flex-row items-stretch"
    >
      {TAB_META.map((tab, idx) => {
        const focused = state.index === idx;
        const Icon = tab.Icon;

        return (
          <Pressable
            key={tab.name}
            onPress={() => {
              const route = state.routes[idx];
              if (!focused && route) {
                navigation.navigate(route.name);
              }
            }}
            className="flex-1 pt-3 pb-2 items-center justify-center relative"
          >
            {focused ? (
              <View className="absolute top-0 left-3 right-3 h-[2px] bg-accent" />
            ) : null}
            <Icon
              size={18}
              strokeWidth={1.75}
              color={focused ? colors.textPrimary : colors.textDim}
            />
            <Text
              className={`font-mono text-[10px] mt-1 tracking-wider uppercase ${
                focused ? 'text-text-primary' : 'text-text-dim'
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}

      {/* Thumb-zone Quick-Log trigger */}
      <Pressable
        onPress={() => router.push('/quick-log')}
        accessibilityLabel="Quick Log"
        className="w-16 bg-accent items-center justify-center active:bg-accent-secondary"
      >
        <Plus size={22} strokeWidth={2.25} color={colors.background} />
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <InstrumentTabBar {...(props as unknown as InstrumentTabBarProps)} />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="grades" />
      <Tabs.Screen name="review" />
      <Tabs.Screen name="radar" />
    </Tabs>
  );
}
