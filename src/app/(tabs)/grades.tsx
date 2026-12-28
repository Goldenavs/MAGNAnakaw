import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import {
  ChevronDown,
  ChevronRight,
  Lock,
  Minus,
  Plus,
  Unlock,
} from 'lucide-react-native';
import type { Subject } from '@/db';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import {
  selectGwaSummary,
  selectPathToTarget,
  selectPostMidtermFinal,
  useAcademicStore,
} from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

type GradesTab = 'term' | 'solver' | 'baseline';

const ACCORDION_LAYOUT = LinearTransition.springify().damping(22).stiffness(240);

const TAB_OPTIONS = [
  { value: 'term', label: 'Term' },
  { value: 'solver', label: 'Solver' },
  { value: 'baseline', label: 'Baseline' },
] as const;

interface PriorTermGroup {
  key: string;
  label: string;
  totalUnits: number;
  subjects: Subject[];
}

function formatSemesterLabel(sem: Subject['semester']): string {
  if (sem === '1st') return '1st Sem';
  if (sem === '2nd') return '2nd Sem';
  return 'Summer';
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function clampGrade(value: number): number {
  return Math.max(1.0, Math.min(5.0, roundTenth(value)));
}

export default function GradesScreen() {
  const router = useRouter();
  const { isDark, palette } = useTheme();
  const subjects = useAcademicStore((s) => s.subjects);
  const grades = useAcademicStore((s) => s.grades);
  const settings = useAcademicStore((s) => s.settings);
  const setGradeMode = useAcademicStore((s) => s.setGradeMode);
  const updateSubjectGrade = useAcademicStore((s) => s.updateSubjectGrade);
  const importBaselineCsv = useAcademicStore((s) => s.importBaselineCsv);

  const mode = settings.gradeMode;
  const [activeTab, setActiveTab] = useState<GradesTab>('term');
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [editingPriorId, setEditingPriorId] = useState<number | null>(null);

  const [solverGrades, setSolverGrades] = useState<Record<string, number>>({});
  const [locks, setLocks] = useState<Record<string, boolean>>({});

  const [expandedTerms, setExpandedTerms] = useState<Record<string, boolean>>({
    'Y1-1st': true,
    'Y1-2nd': true,
  });
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);

  const keycapStyle: ViewStyle = {
    backgroundColor: isDark ? palette.elevated : palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
  };

  const lockedKeycapStyle: ViewStyle = {
    backgroundColor: isDark ? 'rgba(255,107,0,0.14)' : 'rgba(255,107,0,0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.34)',
    borderTopColor: 'rgba(255,107,0,0.48)',
  };

  const wellStyle: ViewStyle = {
    backgroundColor: palette.well,
    borderWidth: 1,
    borderColor: palette.border,
  };

  const gradeBySubjectId = useMemo(
    () => new Map(grades.map((g) => [g.subjectId, g] as const)),
    [grades]
  );

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.isActiveTerm),
    [subjects]
  );

  const priorSubjects = useMemo(
    () => subjects.filter((s) => !s.isActiveTerm),
    [subjects]
  );

  const gwaSummary = useMemo(
    () => selectGwaSummary({ subjects, grades, settings }),
    [subjects, grades, settings]
  );

  const lockedGradesMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of activeSubjects) {
      if (locks[s.code]) {
        const g = gradeBySubjectId.get(s.id);
        map[s.code] = solverGrades[s.code] ?? g?.projectedGrade ?? g?.overallGrade ?? 4.7;
      }
    }
    return map;
  }, [activeSubjects, locks, solverGrades, gradeBySubjectId]);

  const solverResult = useMemo(
    () => selectPathToTarget({ subjects, grades, settings }, lockedGradesMap),
    [subjects, grades, settings, lockedGradesMap]
  );

  const priorTermGroups = useMemo<PriorTermGroup[]>(() => {
    const map = new Map<string, PriorTermGroup>();
    for (const subject of priorSubjects) {
      const key = `Y${subject.yearLevel}-${subject.semester}`;
      const existing = map.get(key);
      if (existing) {
        existing.subjects.push(subject);
        existing.totalUnits += subject.totalUnits;
      } else {
        map.set(key, {
          key,
          label: `Year ${subject.yearLevel} · ${formatSemesterLabel(subject.semester)}`,
          totalUnits: subject.totalUnits,
          subjects: [subject],
        });
      }
    }
    return Array.from(map.values());
  }, [priorSubjects]);

  const baselineTotals = useMemo(() => {
    let gwa = 0;
    let nstp = 0;
    for (const s of priorSubjects) {
      if (s.isGwaCounted) gwa += s.totalUnits;
      else nstp += s.totalUnits;
    }
    return { gwa, nstp };
  }, [priorSubjects]);

  const handleToggleLock = (code: string) => {
    setLocks((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const handleStepSolverGrade = (code: string, delta: number) => {
    setSolverGrades((prev) => {
      const current = prev[code] ?? 4.7;
      return { ...prev, [code]: clampGrade(current + delta) };
    });
    setLocks((prev) => (prev[code] ? prev : { ...prev, [code]: true }));
  };

  const handleResetSolver = () => {
    const next: Record<string, number> = {};
    for (const s of activeSubjects) {
      const g = gradeBySubjectId.get(s.id);
      next[s.code] = g?.projectedGrade ?? g?.overallGrade ?? 4.7;
    }
    setSolverGrades(next);
    setLocks({});
  };

  const handleStepTermField = (
    subject: Subject,
    field: 'midtermGrade' | 'finalTermGrade' | 'projectedGrade' | 'overallGrade',
    delta: number
  ) => {
    const existing = gradeBySubjectId.get(subject.id);
    const currentVal = existing?.[field] ?? 4.5;
    const nextVal = clampGrade(currentVal + delta);

    if (field === 'midtermGrade' || field === 'finalTermGrade') {
      const nextMid =
        field === 'midtermGrade' ? nextVal : (existing?.midtermGrade ?? null);
      const nextFin =
        field === 'finalTermGrade' ? nextVal : (existing?.finalTermGrade ?? null);
      const computedOverall =
        nextMid !== null && nextFin !== null
          ? clampGrade(nextMid * subject.midtermWeight + nextFin * subject.finalWeight)
          : (existing?.overallGrade ?? null);

      updateSubjectGrade(subject.id, {
        midtermGrade: nextMid,
        finalTermGrade: nextFin,
        overallGrade: computedOverall,
        projectedGrade: computedOverall ?? existing?.projectedGrade ?? nextVal,
        isConfirmed: computedOverall !== null ? true : (existing?.isConfirmed ?? false),
      });
    } else if (field === 'overallGrade') {
      updateSubjectGrade(subject.id, {
        overallGrade: nextVal,
        isConfirmed: true,
      });
    } else {
      updateSubjectGrade(subject.id, {
        projectedGrade: nextVal,
      });
    }
  };

  const handleStepPriorGrade = (subject: Subject, delta: number) => {
    const existing = gradeBySubjectId.get(subject.id);
    const nextVal = clampGrade((existing?.overallGrade ?? 4.5) + delta);
    updateSubjectGrade(subject.id, {
      overallGrade: nextVal,
      projectedGrade: nextVal,
      isConfirmed: true,
    });
  };

  const handleImportCsv = async () => {
    try {
      const result = await importBaselineCsv();
      if (!result) return;
      if (result.imported > 0) {
        setCsvFeedback(
          `Imported ${result.imported} grade${result.imported === 1 ? '' : 's'}${
            result.skipped > 0 ? ` · ${result.skipped} skipped` : ''
          }`
        );
      } else if (result.errors.length > 0) {
        setCsvFeedback(result.errors[0]);
      } else {
        setCsvFeedback('No matching subject codes found');
      }
    } catch {
      setCsvFeedback('Unable to read CSV file');
    }
  };

  const handleToggleTermGroup = (key: string) => {
    setExpandedTerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const headerModeToggle = (
    <TactilePressable
      onPress={() => setGradeMode(mode === 'confirmed' ? 'projected' : 'confirmed')}
      scaleTo={0.96}
      style={{
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.border,
        borderTopColor: palette.specular,
      }}
      className="flex-row items-center gap-2 px-3 py-1.5 rounded-xl"
    >
      <LedDot
        color={mode === 'projected' ? palette.accent : palette.textDim}
        size={5}
        halo={mode === 'projected'}
      />
      <Text
        style={{ color: mode === 'projected' ? palette.accent : palette.textMuted }}
        className="font-sans-medium text-xs"
      >
        {mode === 'projected' ? 'Projected' : 'Confirmed'}
      </Text>
    </TactilePressable>
  );

  return (
    <ChassisBackground>
      <SafeAreaView edges={['top']} className="flex-1">
        <ScreenHeader title="Grades" right={headerModeToggle} />

        <View className="px-6 pt-1 pb-5">
          <SegmentSwitch
            options={TAB_OPTIONS}
            value={activeTab}
            onChange={setActiveTab}
          />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'term' ? (
            <Animated.View entering={FadeIn.duration(220)} className="gap-6">
              {/* Quiet GWA summary line */}
              <View className="flex-row items-baseline justify-between px-1">
                <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
                  <Text
                    style={{
                      color: mode === 'projected' ? palette.accent : palette.textPrimary,
                      fontVariant: ['tabular-nums'],
                    }}
                    className="font-mono-semibold text-base"
                  >
                    {gwaSummary.activeGwa !== null
                      ? gwaSummary.activeGwa.toFixed(2)
                      : '—'}
                  </Text>{' '}
                  sem{'  ·  '}
                  <Text
                    style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                    className="font-mono-semibold text-base"
                  >
                    {gwaSummary.cumulativeGwa !== null
                      ? gwaSummary.cumulativeGwa.toFixed(2)
                      : '—'}
                  </Text>{' '}
                  cum
                </Text>

                <Text
                  style={{ color: palette.textDim, fontVariant: ['tabular-nums'] }}
                  className="font-mono text-xs"
                >
                  {`${gwaSummary.activeUnits.toFixed(0)}u`}
                </Text>
              </View>

              {/* Tactile subject list */}
              <TactileCard noPadding className="overflow-hidden">
                {activeSubjects.map((s, idx) => {
                  const record = gradeBySubjectId.get(s.id);
                  const displayGrade =
                    mode === 'confirmed'
                      ? record?.isConfirmed
                        ? record.overallGrade
                        : null
                      : (record?.projectedGrade ?? record?.overallGrade ?? null);
                  const isEditing = editingSubjectId === s.id;

                  return (
                    <Animated.View key={s.id} layout={ACCORDION_LAYOUT}>
                      <View className="flex-row items-center justify-between px-5 py-4">
                        <TactilePressable
                          onPress={() => router.push(`/subject/${s.code}` as Href)}
                          scaleTo={0.99}
                          className="flex-row items-start gap-3 flex-1 pr-4"
                        >
                          <LedDot color={s.colorHex} size={6} style={{ marginTop: 4 }} />
                          <View className="flex-1">
                            <Text
                              style={{ color: palette.textPrimary }}
                              className="font-sans-semibold text-[15px]"
                            >
                              {s.code}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{ color: palette.textMuted }}
                              className="font-sans text-xs mt-0.5"
                            >
                              {s.name}
                            </Text>
                            <Text
                              style={{
                                color: palette.textDim,
                                fontVariant: ['tabular-nums'],
                              }}
                              className="font-mono text-xs mt-1"
                            >
                              Mid{' '}
                              {record?.midtermGrade !== null &&
                              record?.midtermGrade !== undefined
                                ? record.midtermGrade.toFixed(1)
                                : '—'}{' '}
                              · Fin{' '}
                              {record?.finalTermGrade !== null &&
                              record?.finalTermGrade !== undefined
                                ? record.finalTermGrade.toFixed(1)
                                : '—'}
                            </Text>
                          </View>
                        </TactilePressable>

                        <TactilePressable
                          onPress={() =>
                            setEditingSubjectId((prev) => (prev === s.id ? null : s.id))
                          }
                          hitSlop={10}
                          scaleTo={0.95}
                          accessibilityLabel={`Edit grade for ${s.code}`}
                          style={wellStyle}
                          className="px-3 py-1.5 rounded-xl"
                        >
                          <Text
                            style={{
                              color:
                                mode === 'projected' && displayGrade !== null
                                  ? palette.accent
                                  : palette.textPrimary,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="font-mono-semibold text-lg"
                          >
                            {displayGrade !== null ? displayGrade.toFixed(1) : '—'}
                          </Text>
                        </TactilePressable>
                      </View>

                      {isEditing ? (
                        <Animated.View
                          entering={FadeIn.duration(180)}
                          style={{
                            backgroundColor: palette.well,
                            borderTopWidth: 1,
                            borderTopColor: palette.hairline,
                          }}
                          className="px-5 py-3.5 gap-3"
                        >
                          {(
                            [
                              {
                                key: 'midtermGrade',
                                label: 'Midterm',
                                val: record?.midtermGrade ?? null,
                              },
                              {
                                key: 'finalTermGrade',
                                label: 'Final',
                                val: record?.finalTermGrade ?? null,
                              },
                              {
                                key:
                                  mode === 'confirmed'
                                    ? 'overallGrade'
                                    : 'projectedGrade',
                                label: mode === 'confirmed' ? 'Confirmed' : 'Projected',
                                val:
                                  mode === 'confirmed'
                                    ? (record?.overallGrade ?? null)
                                    : (record?.projectedGrade ?? null),
                              },
                            ] as const
                          ).map((row) => (
                            <View
                              key={row.key}
                              className="flex-row items-center justify-between"
                            >
                              <Text
                                style={{ color: palette.textMuted }}
                                className="font-sans text-xs"
                              >
                                {row.label}
                              </Text>
                              <View className="flex-row items-center gap-1.5">
                                <TactilePressable
                                  onPress={() => handleStepTermField(s, row.key, -0.1)}
                                  scaleTo={0.92}
                                  style={keycapStyle}
                                  className="w-8 h-8 rounded-lg items-center justify-center"
                                >
                                  <Minus
                                    size={13}
                                    strokeWidth={2}
                                    color={palette.textPrimary}
                                  />
                                </TactilePressable>
                                <Text
                                  style={{
                                    color: palette.textPrimary,
                                    fontVariant: ['tabular-nums'],
                                  }}
                                  className="w-10 text-center font-mono-medium text-sm"
                                >
                                  {row.val !== null ? row.val.toFixed(1) : '—'}
                                </Text>
                                <TactilePressable
                                  onPress={() => handleStepTermField(s, row.key, 0.1)}
                                  scaleTo={0.92}
                                  style={keycapStyle}
                                  className="w-8 h-8 rounded-lg items-center justify-center"
                                >
                                  <Plus
                                    size={13}
                                    strokeWidth={2}
                                    color={palette.textPrimary}
                                  />
                                </TactilePressable>
                              </View>
                            </View>
                          ))}
                        </Animated.View>
                      ) : null}

                      {idx < activeSubjects.length - 1 ? (
                        <View
                          style={{ height: 1, backgroundColor: palette.hairline }}
                          className="mx-5"
                        />
                      ) : null}
                    </Animated.View>
                  );
                })}
              </TactileCard>
            </Animated.View>
          ) : null}

          {activeTab === 'solver' ? (
            <Animated.View entering={FadeIn.duration(220)} className="gap-6">
              {/* Focal summary block */}
              <TactileCard className="p-5">
                <View className="flex-row items-center justify-between">
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans-medium text-sm"
                  >
                    Required for{' '}
                    <Text
                      style={{
                        color: palette.textPrimary,
                        fontVariant: ['tabular-nums'],
                      }}
                      className="font-mono-semibold"
                    >
                      {settings.targetCumGwa.toFixed(2)}
                    </Text>
                  </Text>

                  <Pressable
                    onPress={handleResetSolver}
                    className="py-0.5 px-1 active:opacity-60"
                  >
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans-medium text-xs"
                    >
                      Reset
                    </Text>
                  </Pressable>
                </View>

                <View className="flex-row items-baseline gap-3 mt-2.5">
                  <Text
                    style={{
                      color: solverResult.isImpossible
                        ? palette.atRisk
                        : palette.textPrimary,
                      fontVariant: ['tabular-nums'],
                    }}
                    className="font-mono-semibold text-4xl"
                  >
                    {solverResult.requiredGrade === null
                      ? (solverResult.projectedCumGwa?.toFixed(2) ?? '—')
                      : solverResult.requiredGrade > 5.0
                        ? '> 5.00'
                        : solverResult.requiredGrade <= 1.0
                          ? '≤ 1.00'
                          : solverResult.requiredGrade.toFixed(2)}
                  </Text>

                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-xs"
                  >
                    {solverResult.requiredGrade === null
                      ? 'simulated cum'
                      : `in ${solverResult.unlockedUnits.toFixed(0)}u unlocked`}
                  </Text>
                </View>

                {solverResult.isImpossible ? (
                  <View
                    style={{
                      backgroundColor: isDark
                        ? 'rgba(239,68,68,0.12)'
                        : 'rgba(220,38,38,0.08)',
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(239,68,68,0.28)'
                        : 'rgba(220,38,38,0.22)',
                    }}
                    className="mt-4 rounded-xl px-4 py-3"
                  >
                    <Text
                      style={{ color: palette.atRisk }}
                      className="font-sans-medium text-xs"
                    >
                      Above 5.00 ceiling — raise a locked grade or unlock a subject
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={{ color: palette.textDim }}
                    className="font-sans text-xs mt-3"
                  >
                    <Text
                      style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium"
                    >
                      {gwaSummary.requiredSemGwa.toFixed(2)}
                    </Text>{' '}
                    sem needed · Simulated{' '}
                    <Text
                      style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium"
                    >
                      {solverResult.projectedCumGwa !== null
                        ? solverResult.projectedCumGwa.toFixed(2)
                        : '—'}
                    </Text>{' '}
                    cum
                  </Text>
                )}
              </TactileCard>

              {/* 6 spacious solver rows */}
              <TactileCard noPadding className="overflow-hidden">
                {activeSubjects.map((s, idx) => {
                  const isLocked = Boolean(locks[s.code]);
                  const record = gradeBySubjectId.get(s.id);
                  const gradeValue =
                    solverGrades[s.code] ??
                    record?.projectedGrade ??
                    record?.overallGrade ??
                    4.7;
                  const targetForSubject = isLocked
                    ? gradeValue
                    : (solverResult.requiredGrade ?? gradeValue);
                  const midtermBaseline = record?.midtermGrade ?? gradeValue;
                  const postMidterm = selectPostMidtermFinal(
                    midtermBaseline,
                    targetForSubject,
                    s.midtermWeight,
                    s.finalWeight
                  );

                  return (
                    <View key={s.id}>
                      <View className="flex-row items-center justify-between px-5 py-4">
                        <View className="flex-row items-center gap-3 flex-1 pr-3">
                          <TactilePressable
                            onPress={() => handleToggleLock(s.code)}
                            scaleTo={0.93}
                            accessibilityLabel={
                              isLocked ? `Unlock ${s.code}` : `Lock ${s.code}`
                            }
                            style={isLocked ? lockedKeycapStyle : keycapStyle}
                            className="w-9 h-9 rounded-xl items-center justify-center"
                          >
                            {isLocked ? (
                              <Lock size={15} strokeWidth={2} color={palette.accent} />
                            ) : (
                              <Unlock
                                size={15}
                                strokeWidth={1.75}
                                color={palette.textDim}
                              />
                            )}
                          </TactilePressable>

                          <View className="flex-1">
                            <View className="flex-row items-center gap-1.5">
                              <LedDot color={s.colorHex} size={5} />
                              <Text
                                style={{ color: palette.textPrimary }}
                                className="font-sans-semibold text-[15px]"
                              >
                                {s.code}
                              </Text>
                            </View>
                            <Text
                              style={{
                                color: postMidterm.isImpossible
                                  ? palette.atRisk
                                  : palette.textDim,
                              }}
                              className="font-sans text-xs mt-0.5"
                            >
                              Need{' '}
                              <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-mono-medium"
                              >
                                {Math.max(1.0, postMidterm.requiredFinalGrade).toFixed(2)}
                              </Text>{' '}
                              final
                            </Text>
                          </View>
                        </View>

                        <View
                          style={wellStyle}
                          className="flex-row items-center gap-1 p-1 rounded-xl"
                        >
                          <TactilePressable
                            onPress={() => handleStepSolverGrade(s.code, -0.1)}
                            scaleTo={0.92}
                            accessibilityLabel={`Decrease ${s.code} grade`}
                            style={keycapStyle}
                            className="w-8 h-8 rounded-lg items-center justify-center"
                          >
                            <Minus
                              size={13}
                              strokeWidth={2}
                              color={palette.textPrimary}
                            />
                          </TactilePressable>

                          <Text
                            style={{
                              color: isLocked ? palette.accent : palette.textPrimary,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="w-10 text-center font-mono-semibold text-base"
                          >
                            {gradeValue.toFixed(1)}
                          </Text>

                          <TactilePressable
                            onPress={() => handleStepSolverGrade(s.code, 0.1)}
                            scaleTo={0.92}
                            accessibilityLabel={`Increase ${s.code} grade`}
                            style={keycapStyle}
                            className="w-8 h-8 rounded-lg items-center justify-center"
                          >
                            <Plus size={13} strokeWidth={2} color={palette.textPrimary} />
                          </TactilePressable>
                        </View>
                      </View>

                      {idx < activeSubjects.length - 1 ? (
                        <View
                          style={{ height: 1, backgroundColor: palette.hairline }}
                          className="mx-5"
                        />
                      ) : null}
                    </View>
                  );
                })}
              </TactileCard>
            </Animated.View>
          ) : null}

          {activeTab === 'baseline' ? (
            <Animated.View entering={FadeIn.duration(220)} className="gap-5">
              {/* Quiet Baseline summary + Import CSV */}
              <View className="flex-row items-center justify-between px-1">
                <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
                  <Text
                    style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                    className="font-mono-medium"
                  >
                    {`${baselineTotals.gwa.toFixed(0)}u`}
                  </Text>{' '}
                  GWA{'  ·  '}
                  <Text
                    style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                    className="font-mono-medium"
                  >
                    {`${baselineTotals.nstp.toFixed(0)}u`}
                  </Text>{' '}
                  NSTP
                </Text>

                <Pressable
                  onPress={() => void handleImportCsv()}
                  className="py-1 active:opacity-70"
                >
                  <Text
                    style={{ color: palette.accent }}
                    className="font-sans-medium text-sm"
                  >
                    Import CSV
                  </Text>
                </Pressable>
              </View>

              {csvFeedback ? (
                <TactileCard className="px-5 py-3.5 flex-row items-center justify-between">
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-xs flex-1 pr-3"
                  >
                    {csvFeedback}
                  </Text>
                  <Pressable onPress={() => setCsvFeedback(null)}>
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans-medium text-xs"
                    >
                      Dismiss
                    </Text>
                  </Pressable>
                </TactileCard>
              ) : null}

              {/* Collapsible term groups */}
              <View className="gap-3.5">
                {priorTermGroups.map((group) => {
                  const expanded = Boolean(expandedTerms[group.key]);

                  return (
                    <Animated.View key={group.key} layout={ACCORDION_LAYOUT}>
                      <TactileCard noPadding className="overflow-hidden">
                        <TactilePressable
                          onPress={() => handleToggleTermGroup(group.key)}
                          scaleTo={0.99}
                          className="flex-row items-center justify-between px-5 py-4"
                        >
                          <Text
                            style={{ color: palette.textPrimary }}
                            className="font-sans-semibold text-[15px]"
                          >
                            {group.label}
                          </Text>

                          <View className="flex-row items-center gap-2.5">
                            <Text
                              style={{
                                color: palette.textMuted,
                                fontVariant: ['tabular-nums'],
                              }}
                              className="font-mono text-xs"
                            >
                              {`${group.totalUnits.toFixed(0)}u`}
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
                          <Animated.View entering={FadeIn.duration(180)}>
                            {group.subjects.map((subj) => {
                              const record = gradeBySubjectId.get(subj.id);
                              const isEditingPrior = editingPriorId === subj.id;

                              return (
                                <Animated.View key={subj.id} layout={ACCORDION_LAYOUT}>
                                  <View
                                    style={{
                                      height: 1,
                                      backgroundColor: palette.hairline,
                                    }}
                                    className="mx-5"
                                  />
                                  <TactilePressable
                                    disabled={!subj.isGwaCounted}
                                    scaleTo={0.99}
                                    onPress={() =>
                                      setEditingPriorId((prev) =>
                                        prev === subj.id ? null : subj.id
                                      )
                                    }
                                    className="flex-row items-center justify-between px-5 py-3.5"
                                  >
                                    <View className="flex-1 pr-4">
                                      <Text
                                        style={{
                                          color: subj.isGwaCounted
                                            ? palette.textPrimary
                                            : palette.textMuted,
                                        }}
                                        className="font-sans-medium text-sm"
                                      >
                                        {subj.code}
                                      </Text>
                                      <Text
                                        numberOfLines={1}
                                        style={{ color: palette.textDim }}
                                        className="font-sans text-xs mt-0.5"
                                      >
                                        {subj.name}
                                      </Text>
                                    </View>

                                    {subj.isGwaCounted ? (
                                      <Text
                                        style={{
                                          color: palette.textPrimary,
                                          fontVariant: ['tabular-nums'],
                                        }}
                                        className="font-mono-medium text-sm"
                                      >
                                        {record?.overallGrade !== null &&
                                        record?.overallGrade !== undefined
                                          ? record.overallGrade.toFixed(1)
                                          : '—'}
                                      </Text>
                                    ) : (
                                      <Text
                                        style={{ color: palette.textDim }}
                                        className="font-sans text-xs"
                                      >
                                        Non-GWA
                                      </Text>
                                    )}
                                  </TactilePressable>

                                  {isEditingPrior && subj.isGwaCounted ? (
                                    <Animated.View
                                      entering={FadeIn.duration(180)}
                                      style={{
                                        backgroundColor: palette.well,
                                        borderTopWidth: 1,
                                        borderTopColor: palette.hairline,
                                      }}
                                      className="px-5 py-2.5 flex-row items-center justify-between"
                                    >
                                      <Text
                                        style={{ color: palette.textMuted }}
                                        className="font-sans text-xs"
                                      >
                                        Official grade
                                      </Text>
                                      <View className="flex-row items-center gap-1.5">
                                        <TactilePressable
                                          onPress={() => handleStepPriorGrade(subj, -0.1)}
                                          scaleTo={0.92}
                                          style={keycapStyle}
                                          className="w-8 h-8 rounded-lg items-center justify-center"
                                        >
                                          <Minus
                                            size={13}
                                            strokeWidth={2}
                                            color={palette.textPrimary}
                                          />
                                        </TactilePressable>
                                        <Text
                                          style={{
                                            color: palette.accent,
                                            fontVariant: ['tabular-nums'],
                                          }}
                                          className="w-10 text-center font-mono-medium text-sm"
                                        >
                                          {record?.overallGrade !== null &&
                                          record?.overallGrade !== undefined
                                            ? record.overallGrade.toFixed(1)
                                            : '—'}
                                        </Text>
                                        <TactilePressable
                                          onPress={() => handleStepPriorGrade(subj, 0.1)}
                                          scaleTo={0.92}
                                          style={keycapStyle}
                                          className="w-8 h-8 rounded-lg items-center justify-center"
                                        >
                                          <Plus
                                            size={13}
                                            strokeWidth={2}
                                            color={palette.textPrimary}
                                          />
                                        </TactilePressable>
                                      </View>
                                    </Animated.View>
                                  ) : null}
                                </Animated.View>
                              );
                            })}
                          </Animated.View>
                        ) : null}
                      </TactileCard>
                    </Animated.View>
                  );
                })}
              </View>
            </Animated.View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ChassisBackground>
  );
}
