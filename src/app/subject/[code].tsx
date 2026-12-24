import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
} from 'lucide-react-native';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_SYLLABUS_BY_SUBJECT,
  type ActiveSubjectUi,
} from '@/data/mockUi';
import { Rule } from '@/components/ui/Rule';
import { colors } from '@/theme/tokens';

const SCALE_MIN = 3.0;
const SCALE_MAX = 5.0;
const SCALE_TICKS = [3.0, 3.5, 4.0, 4.5, 5.0];

function toScalePct(grade: number): number {
  const ratio = (grade - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
  return Math.max(0, Math.min(100, ratio * 100));
}

function statusMeta(status: ActiveSubjectUi['status']): {
  label: string;
  color: string;
} {
  if (status === 'on-track') {
    return { label: 'ON TRACK', color: colors.onTrack };
  }
  if (status === 'buffer') {
    return { label: 'BUFFER', color: colors.bufferZone };
  }
  return { label: 'AT RISK', color: colors.atRisk };
}

export default function SubjectDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const toggleCategory = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const risk = statusMeta(subject.status);
  const floorPct = toScalePct(subject.floor);
  const currentPct = toScalePct(subject.official);
  const ceilingPct = toScalePct(subject.ceiling);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      {/* 3px top subject color accent line */}
      <View style={{ backgroundColor: subject.colorHex }} className="h-[3px] w-full" />

      {/* Top Navigation Header */}
      <View className="px-5 pt-3.5 pb-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.back()}
              accessibilityLabel="Go back"
              className="w-9 h-9 border border-border bg-surface items-center justify-center active:bg-elevated"
            >
              <ArrowLeft size={17} strokeWidth={2} color={colors.textPrimary} />
            </Pressable>

            <View>
              <Text className="font-display text-2xl text-text-primary tracking-tight">
                {subject.code}
              </Text>
              <Text
                numberOfLines={1}
                className="font-sans text-xs text-text-muted mt-0.5 max-w-[210px]"
              >
                {subject.name}
              </Text>
            </View>
          </View>

          <View className="items-end">
            <Text className="font-mono-semibold text-xs text-text-primary">
              {subject.units.toFixed(1)}u
            </Text>
            <Text className="font-mono text-[10px] text-text-dim mt-0.5">
              {subject.weightPct.toFixed(1)}% TERM
            </Text>
          </View>
        </View>
      </View>
      <Rule strong />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Oversized Standing Readout */}
        <View className="px-5 py-5 bg-surface border-b border-border">
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="font-mono text-[10px] text-text-dim uppercase tracking-wider mb-1">
                Standing
              </Text>
              <Text className="font-mono-bold text-5xl text-text-primary tracking-tight">
                {subject.standingPct.toFixed(1)}%
              </Text>
            </View>

            <View className="items-end pb-1">
              <Text
                style={{ color: risk.color }}
                className="font-mono-bold text-xs tracking-wider uppercase"
              >
                {risk.label}
              </Text>
              <Text className="font-mono-bold text-3xl text-text-primary mt-1">
                {subject.official.toFixed(1)}
              </Text>
              <Text className="font-mono text-[10px] text-text-dim mt-0.5">
                MID {subject.midterm.toFixed(1)} · FIN {subject.finalTerm.toFixed(1)}
              </Text>
            </View>
          </View>

          {/* Dual-Marker Ceiling / Floor Range Instrument Bar */}
          <View className="mt-5 pt-4 border-t border-hairline">
            <View className="h-6 bg-bg border border-border justify-center relative overflow-hidden">
              {/* Reachable Floor-to-Ceiling Band */}
              <View
                style={{
                  left: `${floorPct}%`,
                  width: `${Math.max(1, ceilingPct - floorPct)}%`,
                  backgroundColor: subject.colorHex,
                  opacity: 0.2,
                }}
                className="absolute top-0 bottom-0"
              />

              {/* Calibrated Hairline Ticks */}
              <View className="flex-row justify-between px-1">
                {SCALE_TICKS.map((tick) => (
                  <View key={tick} className="w-[1px] h-2.5 bg-border" />
                ))}
              </View>

              {/* Floor Marker */}
              <View
                style={{ left: `${floorPct}%` }}
                className="absolute top-0 bottom-0 w-[2px] bg-text-muted"
              />

              {/* Ceiling Marker */}
              <View
                style={{ left: `${Math.min(99, ceilingPct)}%` }}
                className="absolute top-0 bottom-0 w-[2px] bg-text-primary"
              />

              {/* Current Grade Needle */}
              <View
                style={{
                  left: `${Math.min(99, currentPct)}%`,
                  backgroundColor: subject.colorHex,
                }}
                className="absolute top-0 bottom-0 w-[3px]"
              />
            </View>

            {/* Range Labels */}
            <View className="flex-row items-center justify-between mt-2">
              <Text className="font-mono text-[11px] text-text-muted">
                Floor{' '}
                <Text className="font-mono-semibold text-text-primary">
                  {subject.floor.toFixed(1)}
                </Text>
              </Text>

              <Text className="font-mono text-[11px] text-text-muted">
                Current{' '}
                <Text style={{ color: subject.colorHex }} className="font-mono-bold">
                  {subject.official.toFixed(1)}
                </Text>
              </Text>

              <Text className="font-mono text-[11px] text-text-muted">
                Ceiling{' '}
                <Text className="font-mono-semibold text-text-primary">
                  {subject.ceiling.toFixed(1)}
                </Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Syllabus Point-Budget Header */}
        <View className="flex-row items-center justify-between px-5 py-3.5 bg-bg border-b border-border">
          <View>
            <Text className="font-mono-semibold text-xs text-text-primary uppercase tracking-wider">
              Syllabus Point-Budget
            </Text>
            <Text className="font-mono text-[10px] text-text-dim mt-0.5">
              {categories.length} CATEGORIES · 100% ALLOCATED
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/quick-log' as Href)}
            className="flex-row items-center gap-1.5 px-3 py-2 border border-accent bg-accent/10 active:bg-accent/20"
          >
            <Plus size={13} strokeWidth={2.25} color={colors.accent} />
            <Text className="font-mono-semibold text-[11px] text-accent uppercase tracking-wider">
              Score
            </Text>
          </Pressable>
        </View>

        {/* Syllabus Categories & Assessment Rows */}
        {categories.map((cat) => {
          const isCollapsed = Boolean(collapsedIds[cat.id]);

          return (
            <View key={cat.id} className="border-b border-border">
              <Pressable
                onPress={() => toggleCategory(cat.id)}
                className="px-5 py-3.5 bg-surface/60 active:bg-surface"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2 flex-1 pr-3">
                    {isCollapsed ? (
                      <ChevronRight size={14} strokeWidth={2} color={colors.textDim} />
                    ) : (
                      <ChevronDown size={14} strokeWidth={2} color={colors.textMuted} />
                    )}
                    <Text className="font-sans-semibold text-sm text-text-primary">
                      {cat.name}
                    </Text>
                    <Text className="font-mono text-[11px] text-text-dim">
                      {cat.weightPct}%
                    </Text>
                  </View>

                  <Text className="font-mono-bold text-sm text-text-primary">
                    {cat.currentPct.toFixed(1)}%
                  </Text>
                </View>

                {/* 2px Category Standing Hairline */}
                <View className="h-[2px] bg-hairline mt-2.5 overflow-hidden">
                  <View
                    style={{
                      width: `${Math.min(100, Math.max(0, cat.currentPct))}%`,
                      backgroundColor: subject.colorHex,
                    }}
                    className="h-full"
                  />
                </View>
              </Pressable>

              {!isCollapsed ? (
                <View className="bg-bg">
                  {cat.items.map((item) => {
                    const pct =
                      item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0;

                    return (
                      <View
                        key={item.id}
                        className="flex-row items-center justify-between pl-10 pr-5 py-3 border-t border-hairline"
                      >
                        <View className="flex-1 pr-3">
                          <Text className="font-sans text-xs text-text-primary">
                            {item.title}
                          </Text>
                          <Text className="font-mono text-[10px] text-text-dim mt-0.5">
                            {item.date}
                          </Text>
                        </View>

                        <View className="flex-row items-baseline gap-2.5">
                          <Text className="font-mono-medium text-xs text-text-primary">
                            {item.earned}/{item.max}
                          </Text>
                          <Text className="w-9 text-right font-mono text-[11px] text-text-muted">
                            {pct}%
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      {/* Bottom 2-Column Quick Jump Bar */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 10) }}
        className="flex-row border-t border-border bg-surface"
      >
        <Pressable
          onPress={() => router.push('/review' as Href)}
          className="flex-1 flex-row items-center justify-center gap-2 py-3.5 border-r border-border active:bg-elevated"
        >
          <FileText size={15} strokeWidth={1.75} color={colors.textPrimary} />
          <Text className="font-mono-medium text-xs text-text-primary uppercase tracking-wider">
            Subject PDFs
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/radar' as Href)}
          className="flex-1 flex-row items-center justify-center gap-2 py-3.5 active:bg-elevated"
        >
          <AlertTriangle size={15} strokeWidth={1.75} color={colors.textPrimary} />
          <Text className="font-mono-medium text-xs text-text-primary uppercase tracking-wider">
            Subject Mistakes
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
