import { type Href, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { VernierMeter } from '@/components/ui/VernierMeter';
import { MOCK_ACTIVE_SUBJECTS, MOCK_RADAR_EVENTS } from '@/data/mockUi';
import { colors } from '@/theme/tokens';

const NEXT_UP_EVENTS = MOCK_RADAR_EVENTS.slice(0, 3);

export default function MissionControlScreen() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader
        title="MAGNAnakaw"
        right={
          <Pressable
            onPress={() => router.push('/settings' as Href)}
            hitSlop={12}
            accessibilityLabel="Settings"
            className="p-1 active:opacity-60"
          >
            <Settings size={20} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 gap-7">
          {/* Serene Hero */}
          <View className="pt-6 pb-1">
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="font-mono-semibold text-6xl text-text-primary tracking-tight"
            >
              4.64
            </Text>

            <View className="flex-row items-center gap-2 mt-2">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono-medium text-sm text-text-muted"
              >
                4.79
              </Text>
              <Text className="font-sans text-sm text-text-dim">sem</Text>
              <Text className="font-sans text-sm text-text-dim">·</Text>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono-medium text-sm text-status-on-track"
              >
                +0.04
              </Text>
              <Text className="font-sans text-sm text-text-dim">buffer</Text>
            </View>

            <View className="mt-6 gap-2.5">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono text-xs text-text-muted"
              >
                3.12 / 4.59 pts left
              </Text>
              <VernierMeter remaining={3.12} total={4.59} tone="accent" />
            </View>
          </View>

          {/* Up Next */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between px-1">
              <Text className="font-sans-semibold text-[15px] text-text-primary">
                Up Next
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/radar' as Href)}
                hitSlop={10}
                className="active:opacity-60"
              >
                <Text className="font-sans text-xs text-text-muted">See all</Text>
              </Pressable>
            </View>

            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {NEXT_UP_EVENTS.map((ev, index) => (
                <View key={ev.id}>
                  <Pressable
                    onPress={() => router.push(`/subject/${ev.subjectCode}` as Href)}
                    className="flex-row items-center justify-between px-5 py-4 gap-4 active:bg-[#1B212C]"
                  >
                    <View className="flex-row items-center gap-3.5 flex-1">
                      <View
                        style={{ backgroundColor: ev.colorHex }}
                        className="w-1.5 h-1.5 rounded-full"
                      />
                      <View className="flex-1 gap-0.5">
                        <Text
                          numberOfLines={1}
                          className="font-sans-medium text-[15px] text-text-primary"
                        >
                          {ev.title}
                        </Text>
                        <Text className="font-sans text-xs text-text-muted">
                          {ev.subjectCode}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium text-xs text-text-muted"
                    >
                      {ev.countdown}
                    </Text>
                  </Pressable>
                  {index < NEXT_UP_EVENTS.length - 1 ? (
                    <View className="h-[1px] bg-white/[0.04] mx-5" />
                  ) : null}
                </View>
              ))}
            </View>
          </View>

          {/* Subjects */}
          <View className="gap-3">
            <Text className="font-sans-semibold text-[15px] text-text-primary px-1">
              Subjects
            </Text>

            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {MOCK_ACTIVE_SUBJECTS.map((subject, index) => (
                <View key={subject.code}>
                  <Pressable
                    onPress={() => router.push(`/subject/${subject.code}` as Href)}
                    className="flex-row items-center justify-between px-5 py-4 gap-4 active:bg-[#1B212C]"
                  >
                    <View className="flex-row items-center gap-3.5 flex-1">
                      <View
                        style={{ backgroundColor: subject.colorHex }}
                        className="w-1.5 h-1.5 rounded-full"
                      />
                      <View className="flex-1 gap-0.5">
                        <Text className="font-sans-medium text-[15px] text-text-primary">
                          {subject.code}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="font-sans text-xs text-text-muted"
                        >
                          {subject.name}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="font-mono-semibold text-base text-text-primary"
                    >
                      {subject.official.toFixed(1)}
                    </Text>
                  </Pressable>
                  {index < MOCK_ACTIVE_SUBJECTS.length - 1 ? (
                    <View className="h-[1px] bg-white/[0.04] mx-5" />
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
