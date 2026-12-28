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
  Trash2,
} from 'lucide-react-native';
import type { TermKind } from '@/db';
import type { AcademicStatus } from '@/domain';
import { selectSubjectPointBudget, useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

const SCALE_MIN = 3.0;
const SCALE_MAX = 5.0;

function toScalePct(grade: number): number {
  const ratio = (grade - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
  return Math.max(0, Math.min(100, ratio * 100));
}

function statusMeta(status: AcademicStatus): {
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

  const subjects = useAcademicStore((s) => s.subjects);
  const grades = useAcademicStore((s) => s.grades);
  const gradingComponents = useAcademicStore((s) => s.gradingComponents);
  const assessments = useAcademicStore((s) => s.assessments);
  const settings = useAcademicStore((s) => s.settings);
  const deleteAssessment = useAcademicStore((s) => s.deleteAssessment);

  const [term, setTerm] = useState<TermKind>('midterm');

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
      <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg px-6 pt-8">
        <Text className="font-sans text-sm text-text-muted">Subject not found.</Text>
      </SafeAreaView>
    );
  }

  const hasLoggedScores = pointBudget.gradedWeight > 0;
  const fallbackGrade = gradeRecord?.projectedGrade ?? gradeRecord?.overallGrade ?? 4.5;
  const displayGrade = hasLoggedScores ? pointBudget.currentGrade : fallbackGrade;
  const displayFloor = hasLoggedScores ? pointBudget.floorGrade : 3.0;
  const displayCeiling = hasLoggedScores ? pointBudget.ceilingGrade : 5.0;
  const risk = statusMeta(pointBudget.status);

  const floorPct = toScalePct(displayFloor);
  const currentPct = toScalePct(displayGrade);
  const ceilingPct = toScalePct(displayCeiling);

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

        <Pressable
          onPress={() => setTerm((prev) => (prev === 'midterm' ? 'final' : 'midterm'))}
          hitSlop={10}
          className="py-1 px-2 active:opacity-70"
        >
          <Text className="font-sans-medium text-xs text-accent">
            {term === 'midterm' ? 'Midterm' : 'Final'}
          </Text>
        </Pressable>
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
              {hasLoggedScores ? `${pointBudget.currentPct.toFixed(1)}%` : '—'}
            </Text>

            <View className="items-end pb-1">
              <Text className="font-mono-semibold text-2xl text-text-primary">
                {displayGrade.toFixed(1)}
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
                  {displayFloor.toFixed(1)}
                </Text>
              </Text>
              <Text className="font-sans text-xs text-text-dim">
                Ceiling{' '}
                <Text className="font-mono-medium text-text-muted">
                  {displayCeiling.toFixed(1)}
                </Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Syllabus Section Header */}
        <View className="flex-row items-center justify-between mt-6 mb-3 px-1">
          <Text className="font-sans-semibold text-sm text-text-muted">Syllabus</Text>

          <Pressable
            onPress={() =>
              router.push(`/quick-log?mode=score&subject=${subject.code}` as Href)
            }
            className="py-1"
          >
            <Text className="font-sans-medium text-sm text-accent">+ Log score</Text>
          </Pressable>
        </View>

        {/* Soft Borderless Syllabus Categories */}
        <View className="bg-[#13171E] rounded-2xl overflow-hidden">
          {subjectComponents.length === 0 ? (
            <View className="px-5 py-6">
              <Text className="font-sans text-sm text-text-muted">
                No syllabus categories configured for this term.
              </Text>
            </View>
          ) : (
            subjectComponents.map((cat, idx) => {
              const expanded = Boolean(expandedIds[cat.id]);
              const catAssessments = assessments.filter((a) => a.componentId === cat.id);
              const breakdown = pointBudget.categories.find((b) => b.id === cat.id);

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
                        {`${cat.weightPercent}%`}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-2.5">
                      <Text className="font-mono-semibold text-sm text-text-primary">
                        {breakdown?.currentPct !== null &&
                        breakdown?.currentPct !== undefined
                          ? `${breakdown.currentPct.toFixed(1)}%`
                          : '—'}
                      </Text>
                      {expanded ? (
                        <ChevronDown
                          size={15}
                          strokeWidth={1.75}
                          color={colors.textMuted}
                        />
                      ) : (
                        <ChevronRight
                          size={15}
                          strokeWidth={1.75}
                          color={colors.textDim}
                        />
                      )}
                    </View>
                  </Pressable>

                  {expanded ? (
                    <View className="bg-[#1B212C]/40 px-5 py-1.5">
                      {catAssessments.length === 0 ? (
                        <Text className="font-sans text-xs text-text-dim py-2.5">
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
                              className="font-sans text-xs text-text-muted flex-1"
                            >
                              {item.title}
                            </Text>
                            <Text className="font-mono text-xs text-text-primary">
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
                                color={colors.textDim}
                              />
                            </Pressable>
                          </View>
                        ))
                      )}
                    </View>
                  ) : null}

                  {idx < subjectComponents.length - 1 ? (
                    <View className="h-[1px] bg-white/[0.04] mx-5" />
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        {/* Quiet Quick Jumps */}
        <View className="flex-row gap-3 mt-7">
          <Pressable
            onPress={() => router.push('/(tabs)/review' as Href)}
            className="flex-1 bg-[#13171E] rounded-2xl py-4 flex-row items-center justify-center gap-2 active:bg-[#1B212C]"
          >
            <FileText size={15} strokeWidth={1.75} color={colors.textMuted} />
            <Text className="font-sans-medium text-sm text-text-primary">PDFs</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/radar' as Href)}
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
