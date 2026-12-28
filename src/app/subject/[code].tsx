import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  Trash2,
} from 'lucide-react-native';
import type { TermKind } from '@/db';
import type { AcademicStatus } from '@/domain';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { selectSubjectPointBudget, useAcademicStore } from '@/stores/useAcademicStore';
import type { ThemePalette } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const SCALE_MIN = 3.0;
const SCALE_MAX = 5.0;
const ACCORDION_LAYOUT = LinearTransition.springify().damping(22).stiffness(240);

function toScalePct(grade: number): number {
  const ratio = (grade - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
  return Math.max(0, Math.min(100, ratio * 100));
}

function statusMeta(
  status: AcademicStatus,
  palette: ThemePalette
): {
  label: string;
  color: string;
} {
  if (status === 'on-track') {
    return { label: 'On track', color: palette.onTrack };
  }
  if (status === 'buffer') {
    return { label: 'Buffer', color: palette.bufferZone };
  }
  return { label: 'At risk', color: palette.atRisk };
}

export default function SubjectDetailScreen() {
  const router = useRouter();
  const { isDark, palette } = useTheme();
  const { code } = useLocalSearchParams<{ code: string }>();

  const subjects = useAcademicStore((s) => s.subjects);
  const grades = useAcademicStore((s) => s.grades);
  const gradingComponents = useAcademicStore((s) => s.gradingComponents);
  const assessments = useAcademicStore((s) => s.assessments);
  const settings = useAcademicStore((s) => s.settings);
  const deleteAssessment = useAcademicStore((s) => s.deleteAssessment);

  const [term, setTerm] = useState<TermKind>('midterm');

  const keycapSurfaceStyle: ViewStyle = {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
    ...(isDark
      ? {}
      : {
          shadowColor: '#141619',
          shadowOpacity: 0.05,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }),
  };

  const subject = useMemo(() => {
    const normalized = typeof code === 'string' ? code.toUpperCase() : '';
    return (
      subjects.find((s) => s.code.toUpperCase() === normalized) ??
      subjects.find((s) => s.isActiveTerm) ??
      subjects[0]
    );
  }, [subjects, code]);

  const gradeRecord = useMemo(
    () => (subject ? grades.find((g) => g.subjectId === subject.id) : undefined),
    [grades, subject]
  );

  const subjectComponents = useMemo(() => {
    if (!subject) return [];
    return gradingComponents.filter((c) => c.subjectId === subject.id && c.term === term);
  }, [gradingComponents, subject, term]);

  const pointBudget = useMemo(() => {
    if (!subject) return null;
    return selectSubjectPointBudget(
      { gradingComponents, assessments },
      subject.id,
      term,
      settings.targetCumGwa
    );
  }, [gradingComponents, assessments, subject, term, settings.targetCumGwa]);

  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  const toggleCategory = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!subject || !pointBudget) {
    return (
      <ChassisBackground>
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 px-6 pt-8">
          <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
            Subject not found.
          </Text>
        </SafeAreaView>
      </ChassisBackground>
    );
  }

  const hasLoggedScores = pointBudget.gradedWeight > 0;
  const fallbackGrade = gradeRecord?.projectedGrade ?? gradeRecord?.overallGrade ?? 4.5;
  const displayGrade = hasLoggedScores ? pointBudget.currentGrade : fallbackGrade;
  const displayFloor = hasLoggedScores ? pointBudget.floorGrade : 3.0;
  const displayCeiling = hasLoggedScores ? pointBudget.ceilingGrade : 5.0;
  const risk = statusMeta(pointBudget.status, palette);

  const floorPct = toScalePct(displayFloor);
  const currentPct = toScalePct(displayGrade);
  const ceilingPct = toScalePct(displayCeiling);

  return (
    <ChassisBackground>
      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        {/* Top Bar */}
        <View className="flex-row items-center gap-3.5 px-6 pt-4 pb-3">
          <TactilePressable
            onPress={() => router.back()}
            scaleTo={0.94}
            accessibilityLabel="Go back"
            style={keycapSurfaceStyle}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
          </TactilePressable>

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <LedDot color={subject.colorHex} size={6} />
              <Text
                style={{ color: palette.textPrimary }}
                className="font-sans-bold text-xl"
              >
                {subject.code}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={{ color: palette.textMuted }}
              className="font-sans text-xs mt-0.5"
            >
              {subject.name}
            </Text>
          </View>

          <TactilePressable
            onPress={() => setTerm((prev) => (prev === 'midterm' ? 'final' : 'midterm'))}
            hitSlop={10}
            scaleTo={0.95}
            style={keycapSurfaceStyle}
            className="px-3 py-1.5 rounded-xl"
          >
            <Text style={{ color: palette.accent }} className="font-sans-medium text-xs">
              {term === 'midterm' ? 'Midterm' : 'Final'}
            </Text>
          </TactilePressable>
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
          <Animated.View key={term} entering={FadeIn.duration(220)}>
            {/* Standing Instrument Readout */}
            <TactileCard className="p-5">
              <View className="flex-row items-end justify-between">
                <Text
                  style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                  className="font-mono-semibold text-5xl tracking-tight"
                >
                  {hasLoggedScores ? `${pointBudget.currentPct.toFixed(1)}%` : '—'}
                </Text>

                <View className="items-end pb-1">
                  <Text
                    style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                    className="font-mono-semibold text-2xl"
                  >
                    {displayGrade.toFixed(1)}
                  </Text>
                  <View className="flex-row items-center gap-1.5 mt-0.5">
                    <LedDot color={risk.color} size={5} />
                    <Text
                      style={{ color: risk.color }}
                      className="font-sans-medium text-xs"
                    >
                      {risk.label}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Recessed Floor / Ceiling Range Track */}
              <View className="mt-6">
                <View
                  style={{
                    backgroundColor: palette.well,
                    borderWidth: 1,
                    borderColor: palette.border,
                  }}
                  className="h-2.5 rounded-full relative overflow-hidden"
                >
                  <View
                    style={{
                      left: `${floorPct}%`,
                      width: `${Math.max(4, ceilingPct - floorPct)}%`,
                      backgroundColor: subject.colorHex,
                      opacity: 0.28,
                    }}
                    className="absolute top-0 bottom-0 rounded-full"
                  />
                  <View
                    style={{
                      left: `${Math.min(95, currentPct)}%`,
                      backgroundColor: subject.colorHex,
                    }}
                    className="absolute top-0 bottom-0 w-2.5 rounded-full"
                  />
                </View>

                <View className="flex-row items-center justify-between mt-2.5">
                  <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                    Floor{' '}
                    <Text
                      style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium"
                    >
                      {displayFloor.toFixed(1)}
                    </Text>
                  </Text>
                  <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                    Ceiling{' '}
                    <Text
                      style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium"
                    >
                      {displayCeiling.toFixed(1)}
                    </Text>
                  </Text>
                </View>
              </View>
            </TactileCard>

            {/* Syllabus Section Header */}
            <View className="flex-row items-center justify-between mt-7 mb-3 px-1">
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans-semibold text-sm"
              >
                Syllabus
              </Text>

              <Pressable
                onPress={() =>
                  router.push(`/quick-log?mode=score&subject=${subject.code}` as Href)
                }
                className="py-1 active:opacity-70"
              >
                <Text
                  style={{ color: palette.accent }}
                  className="font-sans-medium text-sm"
                >
                  + Log score
                </Text>
              </Pressable>
            </View>

            {/* Syllabus Categories */}
            <TactileCard noPadding className="overflow-hidden">
              {subjectComponents.length === 0 ? (
                <View className="px-5 py-6">
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-sm"
                  >
                    No syllabus categories configured for this term.
                  </Text>
                </View>
              ) : (
                subjectComponents.map((cat, idx) => {
                  const expanded = Boolean(expandedIds[cat.id]);
                  const catAssessments = assessments.filter(
                    (a) => a.componentId === cat.id
                  );
                  const breakdown = pointBudget.categories.find((b) => b.id === cat.id);

                  return (
                    <Animated.View key={cat.id} layout={ACCORDION_LAYOUT}>
                      <TactilePressable
                        onPress={() => toggleCategory(cat.id)}
                        scaleTo={0.99}
                        className="flex-row items-center justify-between px-5 py-4"
                      >
                        <View className="flex-1 pr-3">
                          <Text
                            style={{ color: palette.textPrimary }}
                            className="font-sans-medium text-[15px]"
                          >
                            {cat.name}
                          </Text>
                          <Text
                            style={{
                              color: palette.textDim,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="font-mono text-xs mt-0.5"
                          >
                            {`${cat.weightPercent}%`}
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-2.5">
                          <Text
                            style={{
                              color: palette.textPrimary,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="font-mono-semibold text-sm"
                          >
                            {breakdown?.currentPct !== null &&
                            breakdown?.currentPct !== undefined
                              ? `${breakdown.currentPct.toFixed(1)}%`
                              : '—'}
                          </Text>
                          {expanded ? (
                            <ChevronDown
                              size={15}
                              strokeWidth={1.75}
                              color={palette.textMuted}
                            />
                          ) : (
                            <ChevronRight
                              size={15}
                              strokeWidth={1.75}
                              color={palette.textDim}
                            />
                          )}
                        </View>
                      </TactilePressable>

                      {expanded ? (
                        <Animated.View
                          entering={FadeIn.duration(180)}
                          style={{
                            backgroundColor: palette.well,
                            borderTopWidth: 1,
                            borderTopColor: palette.hairline,
                          }}
                          className="px-5 py-1.5"
                        >
                          {catAssessments.length === 0 ? (
                            <Text
                              style={{ color: palette.textDim }}
                              className="font-sans text-xs py-2.5"
                            >
                              No scores logged yet
                            </Text>
                          ) : (
                            catAssessments.map((item) => (
                              <View
                                key={item.id}
                                className="flex-row items-center justify-between py-2.5 gap-3"
                              >
                                <Text
                                  numberOfLines={1}
                                  style={{ color: palette.textMuted }}
                                  className="font-sans text-xs flex-1"
                                >
                                  {item.title}
                                </Text>
                                <Text
                                  style={{
                                    color: palette.textPrimary,
                                    fontVariant: ['tabular-nums'],
                                  }}
                                  className="font-mono text-xs"
                                >
                                  {`${item.scoreEarned}/${item.scoreMax}`}
                                </Text>
                                <Pressable
                                  onPress={() => deleteAssessment(item.id)}
                                  hitSlop={8}
                                  accessibilityLabel={`Delete ${item.title}`}
                                  className="p-1 active:opacity-60"
                                >
                                  <Trash2
                                    size={13}
                                    strokeWidth={1.75}
                                    color={palette.textDim}
                                  />
                                </Pressable>
                              </View>
                            ))
                          )}
                        </Animated.View>
                      ) : null}

                      {idx < subjectComponents.length - 1 ? (
                        <View
                          style={{ height: 1, backgroundColor: palette.hairline }}
                          className="mx-5"
                        />
                      ) : null}
                    </Animated.View>
                  );
                })
              )}
            </TactileCard>
          </Animated.View>

          {/* Tactile Quick Jumps */}
          <View className="flex-row gap-3 mt-7">
            <TactilePressable
              onPress={() => router.push('/(tabs)/review' as Href)}
              scaleTo={0.97}
              style={keycapSurfaceStyle}
              className="flex-1 rounded-2xl py-4 flex-row items-center justify-center gap-2"
            >
              <FileText size={15} strokeWidth={1.75} color={palette.textMuted} />
              <Text
                style={{ color: palette.textPrimary }}
                className="font-sans-medium text-sm"
              >
                PDFs
              </Text>
            </TactilePressable>

            <TactilePressable
              onPress={() => router.push('/(tabs)/radar' as Href)}
              scaleTo={0.97}
              style={keycapSurfaceStyle}
              className="flex-1 rounded-2xl py-4 flex-row items-center justify-center gap-2"
            >
              <AlertTriangle size={15} strokeWidth={1.75} color={palette.textMuted} />
              <Text
                style={{ color: palette.textPrimary }}
                className="font-sans-medium text-sm"
              >
                Mistakes
              </Text>
            </TactilePressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ChassisBackground>
  );
}
