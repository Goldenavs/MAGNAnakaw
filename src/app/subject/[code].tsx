import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
} from 'lucide-react-native';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_SYLLABUS_BY_SUBJECT,
  type ActiveSubjectUi,
} from '@/data/mockUi';
import { colors } from '@/theme/tokens';

const SCALE_MIN = 3.0;
const SCALE_MAX = 5.0;

function toScalePct(grade: number): number {
  const ratio = (grade - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
  return Math.max(0, Math.min(100, ratio * 100));
}

function statusMeta(status: ActiveSubjectUi['status']): {
  label: string;
  color: string;
} {
  if (status === 'on-track') {
    return { label: 'On track', color: colors.onTrack };
  }
  if (status === 'buffer') {
    return { label: 'Buffer', color: colors.bufferZone };
  }
  return { label: 'At risk', color: colors.atRisk };
}

export default function SubjectDetailScreen() {
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code: string }>();

  const subject = useMemo(() => {
    const normalized = typeof code === 'string' ? code.toUpperCase() : '';
    return (
      MOCK_ACTIVE_SUBJECTS.find((s) => s.code.toUpperCase() === normalized) ??
      MOCK_ACTIVE_SUBJECTS[0]
    );
  }, [code]);

  const categories = useMemo(
    () => MOCK_SYLLABUS_BY_SUBJECT[subject.code] ?? MOCK_SYLLABUS_BY_SUBJECT.DEFAULT,
    [subject.code]
  );

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const first = categories[0];
    return first ? { [first.id]: true } : {};
  });

  const toggleCategory = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const risk = statusMeta(subject.status);
  const floorPct = toScalePct(subject.floor);
  const currentPct = toScalePct(subject.official);
  const ceilingPct = toScalePct(subject.ceiling);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      {/* Quiet Top Bar */}
      <View className="flex-row items-center gap-3.5 px-6 pt-4 pb-3">
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          className="w-10 h-10 rounded-xl bg-[#13171E] items-center justify-center active:bg-[#1B212C]"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
        </Pressable>

        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <View
              style={{ backgroundColor: subject.colorHex }}
              className="w-1.5 h-1.5 rounded-full"
            />
            <Text className="font-sans-bold text-xl text-text-primary">
              {subject.code}
            </Text>
          </View>
          <Text numberOfLines={1} className="font-sans text-xs text-text-muted mt-0.5">
            {subject.name}
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Calm Standing Hero */}
        <View className="py-4">
          <View className="flex-row items-end justify-between">
            <Text className="font-mono-semibold text-5xl text-text-primary tracking-tight">
              {subject.standingPct.toFixed(1)}%
            </Text>

            <View className="items-end pb-1">
              <Text className="font-mono-semibold text-2xl text-text-primary">
                {subject.official.toFixed(1)}
              </Text>
              <Text
                style={{ color: risk.color }}
                className="font-sans-medium text-xs mt-0.5"
              >
                {risk.label}
              </Text>
            </View>
          </View>

          {/* Smooth Floor / Ceiling Range Bar */}
          <View className="mt-7">
            <View className="h-1.5 rounded-full bg-[#1B212C] relative overflow-hidden">
              <View
                style={{
                  left: `${floorPct}%`,
                  width: `${Math.max(4, ceilingPct - floorPct)}%`,
                  backgroundColor: subject.colorHex,
                  opacity: 0.3,
                }}
                className="absolute top-0 bottom-0 rounded-full"
              />
              <View
                style={{
                  left: `${Math.min(96, currentPct)}%`,
                  backgroundColor: subject.colorHex,
                }}
                className="absolute top-0 bottom-0 w-2.5 rounded-full"
              />
            </View>

            <View className="flex-row items-center justify-between mt-2.5">
              <Text className="font-sans text-xs text-text-dim">
                Floor{' '}
                <Text className="font-mono-medium text-text-muted">
                  {subject.floor.toFixed(1)}
                </Text>
              </Text>
              <Text className="font-sans text-xs text-text-dim">
                Ceiling{' '}
                <Text className="font-mono-medium text-text-muted">
                  {subject.ceiling.toFixed(1)}
                </Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Syllabus Section Header */}
        <View className="flex-row items-center justify-between mt-6 mb-3 px-1">
          <Text className="font-sans-semibold text-sm text-text-muted">Syllabus</Text>

          <Pressable onPress={() => router.push('/quick-log' as Href)} className="py-1">
            <Text className="font-sans-medium text-sm text-accent">+ Log score</Text>
          </Pressable>
        </View>

        {/* Soft Borderless Syllabus Categories */}
        <View className="bg-[#13171E] rounded-2xl overflow-hidden">
          {categories.map((cat, idx) => {
            const expanded = Boolean(expandedIds[cat.id]);

            return (
              <View key={cat.id}>
                <Pressable
                  onPress={() => toggleCategory(cat.id)}
                  className="flex-row items-center justify-between px-5 py-4 active:bg-[#1B212C]"
                >
                  <View className="flex-1 pr-3">
                    <Text className="font-sans-medium text-[15px] text-text-primary">
                      {cat.name}
                    </Text>
                    <Text className="font-mono text-xs text-text-dim mt-0.5">
                      {cat.weightPct}%
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2.5">
                    <Text className="font-mono-semibold text-sm text-text-primary">
                      {cat.currentPct.toFixed(1)}%
                    </Text>
                    {expanded ? (
                      <ChevronDown
                        size={15}
                        strokeWidth={1.75}
                        color={colors.textMuted}
                      />
                    ) : (
                      <ChevronRight size={15} strokeWidth={1.75} color={colors.textDim} />
                    )}
                  </View>
                </Pressable>

                {expanded ? (
                  <View className="bg-[#1B212C]/40 px-5 py-1.5">
                    {cat.items.map((item) => (
                      <View
                        key={item.id}
                        className="flex-row items-center justify-between py-2.5"
                      >
                        <Text
                          numberOfLines={1}
                          className="font-sans text-xs text-text-muted flex-1 pr-4"
                        >
                          {item.title}
                        </Text>
                        <Text className="font-mono text-xs text-text-primary">
                          {item.earned}/{item.max}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {idx < categories.length - 1 ? (
                  <View className="h-[1px] bg-white/[0.04] mx-5" />
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Quiet Quick Jumps */}
        <View className="flex-row gap-3 mt-7">
          <Pressable
            onPress={() => router.push('/review' as Href)}
            className="flex-1 bg-[#13171E] rounded-2xl py-4 flex-row items-center justify-center gap-2 active:bg-[#1B212C]"
          >
            <FileText size={15} strokeWidth={1.75} color={colors.textMuted} />
            <Text className="font-sans-medium text-sm text-text-primary">PDFs</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/radar' as Href)}
            className="flex-1 bg-[#13171E] rounded-2xl py-4 flex-row items-center justify-center gap-2 active:bg-[#1B212C]"
          >
            <AlertTriangle size={15} strokeWidth={1.75} color={colors.textMuted} />
            <Text className="font-sans-medium text-sm text-text-primary">Mistakes</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
