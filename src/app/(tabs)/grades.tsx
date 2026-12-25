import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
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
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import {
  selectGwaSummary,
  selectPathToTarget,
  selectPostMidtermFinal,
  useAcademicStore,
} from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

type GradesTab = 'term' | 'solver' | 'baseline';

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
    <Pressable
      onPress={() => setGradeMode(mode === 'confirmed' ? 'projected' : 'confirmed')}
      accessibilityRole="button"
      className="py-1"
    >
      <Text
        className={`font-sans-medium text-sm ${
          mode === 'projected' ? 'text-accent' : 'text-text-muted'
        }`}
      >
        {mode === 'projected' ? 'Projected' : 'Confirmed'}
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader title="Grades" right={headerModeToggle} />

      <View className="px-6 pt-1 pb-5">
        <SegmentSwitch options={TAB_OPTIONS} value={activeTab} onChange={setActiveTab} />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'term' ? (
          <View className="gap-6">
            {/* Quiet GWA summary line */}
            <View className="flex-row items-baseline justify-between px-1">
              <Text className="font-sans text-sm text-text-muted">
                <Text
                  className={`font-mono-semibold text-base ${
                    mode === 'projected' ? 'text-accent' : 'text-text-primary'
                  }`}
                >
                  {gwaSummary.activeGwa !== null ? gwaSummary.activeGwa.toFixed(2) : '—'}
                </Text>{' '}
                sem{'  ·  '}
                <Text className="font-mono-semibold text-base text-text-primary">
                  {gwaSummary.cumulativeGwa !== null
                    ? gwaSummary.cumulativeGwa.toFixed(2)
                    : '—'}
                </Text>{' '}
                cum
              </Text>

              <Text className="font-mono text-xs text-text-dim">
                {`${gwaSummary.activeUnits.toFixed(0)}u`}
              </Text>
            </View>

            {/* Soft borderless subject list */}
            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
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
                  <View key={s.id}>
                    <View className="flex-row items-center justify-between px-5 py-4">
                      <Pressable
                        onPress={() => router.push(`/subject/${s.code}` as Href)}
                        className="flex-row items-start gap-3.5 flex-1 pr-4 active:opacity-70"
                      >
                        <View
                          style={{ backgroundColor: s.colorHex }}
                          className="w-1.5 h-1.5 rounded-full mt-2"
                        />
                        <View className="flex-1">
                          <Text className="font-sans-semibold text-[15px] text-text-primary">
                            {s.code}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="font-sans text-xs text-text-muted mt-0.5"
                          >
                            {s.name}
                          </Text>
                          <Text className="font-mono text-xs text-text-dim mt-1">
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
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          setEditingSubjectId((prev) => (prev === s.id ? null : s.id))
                        }
                        hitSlop={10}
                        accessibilityLabel={`Edit grade for ${s.code}`}
                        className="px-2.5 py-1.5 rounded-xl bg-[#1B212C]/60 active:bg-[#1B212C]"
                      >
                        <Text
                          className={`font-mono-semibold text-lg ${
                            mode === 'projected' && displayGrade !== null
                              ? 'text-accent'
                              : 'text-text-primary'
                          }`}
                        >
                          {displayGrade !== null ? displayGrade.toFixed(1) : '—'}
                        </Text>
                      </Pressable>
                    </View>

                    {isEditing ? (
                      <View className="bg-[#1B212C]/45 px-5 py-3.5 gap-3">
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
                                mode === 'confirmed' ? 'overallGrade' : 'projectedGrade',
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
                            <Text className="font-sans text-xs text-text-muted">
                              {row.label}
                            </Text>
                            <View className="flex-row items-center gap-1.5">
                              <Pressable
                                onPress={() => handleStepTermField(s, row.key, -0.1)}
                                className="w-8 h-8 rounded-lg bg-[#13171E] items-center justify-center active:bg-white/10"
                              >
                                <Minus
                                  size={13}
                                  strokeWidth={2}
                                  color={colors.textPrimary}
                                />
                              </Pressable>
                              <Text className="w-10 text-center font-mono-medium text-sm text-text-primary">
                                {row.val !== null ? row.val.toFixed(1) : '—'}
                              </Text>
                              <Pressable
                                onPress={() => handleStepTermField(s, row.key, 0.1)}
                                className="w-8 h-8 rounded-lg bg-[#13171E] items-center justify-center active:bg-white/10"
                              >
                                <Plus
                                  size={13}
                                  strokeWidth={2}
                                  color={colors.textPrimary}
                                />
                              </Pressable>
                            </View>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {idx < activeSubjects.length - 1 ? (
                      <View className="h-[1px] bg-white/[0.04] mx-5" />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {activeTab === 'solver' ? (
          <View className="gap-6">
            {/* Clean focal summary block */}
            <View className="bg-[#13171E] rounded-2xl p-5">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans-medium text-sm text-text-muted">
                  Required for{' '}
                  <Text className="font-mono-semibold text-text-primary">
                    {settings.targetCumGwa.toFixed(2)}
                  </Text>
                </Text>

                <Pressable onPress={handleResetSolver} className="py-0.5 px-1">
                  <Text className="font-sans-medium text-xs text-text-dim">Reset</Text>
                </Pressable>
              </View>

              <View className="flex-row items-baseline gap-3 mt-2.5">
                <Text
                  className={`font-mono-semibold text-4xl ${
                    solverResult.isImpossible
                      ? 'text-status-at-risk'
                      : 'text-text-primary'
                  }`}
                >
                  {solverResult.requiredGrade === null
                    ? (solverResult.projectedCumGwa?.toFixed(2) ?? '—')
                    : solverResult.requiredGrade > 5.0
                      ? '> 5.00'
                      : solverResult.requiredGrade <= 1.0
                        ? '≤ 1.00'
                        : solverResult.requiredGrade.toFixed(2)}
                </Text>

                <Text className="font-sans text-xs text-text-muted">
                  {solverResult.requiredGrade === null
                    ? 'simulated cum'
                    : `in ${solverResult.unlockedUnits.toFixed(0)}u unlocked`}
                </Text>
              </View>

              {solverResult.isImpossible ? (
                <View className="mt-4 bg-status-at-risk/10 rounded-xl px-4 py-3">
                  <Text className="font-sans-medium text-xs text-status-at-risk">
                    Above 5.00 ceiling — raise a locked grade or unlock a subject
                  </Text>
                </View>
              ) : (
                <Text className="font-sans text-xs text-text-dim mt-3">
                  <Text className="font-mono-medium text-text-muted">
                    {gwaSummary.requiredSemGwa.toFixed(2)}
                  </Text>{' '}
                  sem needed · Simulated{' '}
                  <Text className="font-mono-medium text-text-muted">
                    {solverResult.projectedCumGwa !== null
                      ? solverResult.projectedCumGwa.toFixed(2)
                      : '—'}
                  </Text>{' '}
                  cum
                </Text>
              )}
            </View>

            {/* 6 spacious solver rows */}
            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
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
                      <View className="flex-row items-center gap-3.5 flex-1 pr-3">
                        <Pressable
                          onPress={() => handleToggleLock(s.code)}
                          accessibilityLabel={
                            isLocked ? `Unlock ${s.code}` : `Lock ${s.code}`
                          }
                          className={`w-9 h-9 rounded-xl items-center justify-center ${
                            isLocked ? 'bg-accent/15' : 'bg-[#1B212C]'
                          }`}
                        >
                          {isLocked ? (
                            <Lock size={15} strokeWidth={2} color={colors.accent} />
                          ) : (
                            <Unlock size={15} strokeWidth={1.75} color={colors.textDim} />
                          )}
                        </Pressable>

                        <View className="flex-1">
                          <View className="flex-row items-center gap-2">
                            <View
                              style={{ backgroundColor: s.colorHex }}
                              className="w-1.5 h-1.5 rounded-full"
                            />
                            <Text className="font-sans-semibold text-[15px] text-text-primary">
                              {s.code}
                            </Text>
                          </View>
                          <Text
                            className={`font-sans text-xs mt-0.5 ${
                              postMidterm.isImpossible
                                ? 'text-status-at-risk'
                                : 'text-text-dim'
                            }`}
                          >
                            Need{' '}
                            <Text className="font-mono-medium">
                              {Math.max(1.0, postMidterm.requiredFinalGrade).toFixed(2)}
                            </Text>{' '}
                            final
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row items-center gap-1.5">
                        <Pressable
                          onPress={() => handleStepSolverGrade(s.code, -0.1)}
                          accessibilityLabel={`Decrease ${s.code} grade`}
                          className="w-9 h-9 rounded-xl bg-[#1B212C] items-center justify-center active:bg-white/10"
                        >
                          <Minus size={14} strokeWidth={2} color={colors.textPrimary} />
                        </Pressable>

                        <Text
                          className={`w-11 text-center font-mono-semibold text-base ${
                            isLocked ? 'text-accent' : 'text-text-primary'
                          }`}
                        >
                          {gradeValue.toFixed(1)}
                        </Text>

                        <Pressable
                          onPress={() => handleStepSolverGrade(s.code, 0.1)}
                          accessibilityLabel={`Increase ${s.code} grade`}
                          className="w-9 h-9 rounded-xl bg-[#1B212C] items-center justify-center active:bg-white/10"
                        >
                          <Plus size={14} strokeWidth={2} color={colors.textPrimary} />
                        </Pressable>
                      </View>
                    </View>

                    {idx < activeSubjects.length - 1 ? (
                      <View className="h-[1px] bg-white/[0.04] mx-5" />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {activeTab === 'baseline' ? (
          <View className="gap-5">
            {/* Quiet Baseline summary + Import CSV */}
            <View className="flex-row items-center justify-between px-1">
              <Text className="font-sans text-sm text-text-muted">
                <Text className="font-mono-medium text-text-primary">
                  {`${baselineTotals.gwa.toFixed(0)}u`}
                </Text>{' '}
                GWA{'  ·  '}
                <Text className="font-mono-medium text-text-primary">
                  {`${baselineTotals.nstp.toFixed(0)}u`}
                </Text>{' '}
                NSTP
              </Text>

              <Pressable onPress={() => void handleImportCsv()} className="py-1">
                <Text className="font-sans-medium text-sm text-accent">Import CSV</Text>
              </Pressable>
            </View>

            {csvFeedback ? (
              <View className="bg-[#13171E] rounded-2xl px-5 py-3.5 flex-row items-center justify-between">
                <Text className="font-sans text-xs text-text-muted flex-1 pr-3">
                  {csvFeedback}
                </Text>
                <Pressable onPress={() => setCsvFeedback(null)}>
                  <Text className="font-sans-medium text-xs text-text-dim">Dismiss</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Calm collapsible term groups */}
            <View className="gap-3.5">
              {priorTermGroups.map((group) => {
                const expanded = Boolean(expandedTerms[group.key]);

                return (
                  <View
                    key={group.key}
                    className="bg-[#13171E] rounded-2xl overflow-hidden"
                  >
                    <Pressable
                      onPress={() => handleToggleTermGroup(group.key)}
                      className="flex-row items-center justify-between px-5 py-4 active:bg-[#1B212C]"
                    >
                      <Text className="font-sans-semibold text-[15px] text-text-primary">
                        {group.label}
                      </Text>

                      <View className="flex-row items-center gap-2.5">
                        <Text className="font-mono text-xs text-text-muted">
                          {`${group.totalUnits.toFixed(0)}u`}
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
                      <View>
                        {group.subjects.map((subj) => {
                          const record = gradeBySubjectId.get(subj.id);
                          const isEditingPrior = editingPriorId === subj.id;

                          return (
                            <View key={subj.id}>
                              <View className="h-[1px] bg-white/[0.04] mx-5" />
                              <Pressable
                                disabled={!subj.isGwaCounted}
                                onPress={() =>
                                  setEditingPriorId((prev) =>
                                    prev === subj.id ? null : subj.id
                                  )
                                }
                                className="flex-row items-center justify-between px-5 py-3.5 active:bg-[#1B212C]"
                              >
                                <View className="flex-1 pr-4">
                                  <Text
                                    className={`font-sans-medium text-sm ${
                                      subj.isGwaCounted
                                        ? 'text-text-primary'
                                        : 'text-text-muted'
                                    }`}
                                  >
                                    {subj.code}
                                  </Text>
                                  <Text
                                    numberOfLines={1}
                                    className="font-sans text-xs text-text-dim mt-0.5"
                                  >
                                    {subj.name}
                                  </Text>
                                </View>

                                {subj.isGwaCounted ? (
                                  <Text className="font-mono-medium text-sm text-text-primary">
                                    {record?.overallGrade !== null &&
                                    record?.overallGrade !== undefined
                                      ? record.overallGrade.toFixed(1)
                                      : '—'}
                                  </Text>
                                ) : (
                                  <Text className="font-sans text-xs text-text-dim">
                                    Non-GWA
                                  </Text>
                                )}
                              </Pressable>

                              {isEditingPrior && subj.isGwaCounted ? (
                                <View className="bg-[#1B212C]/45 px-5 py-2.5 flex-row items-center justify-between">
                                  <Text className="font-sans text-xs text-text-muted">
                                    Official grade
                                  </Text>
                                  <View className="flex-row items-center gap-1.5">
                                    <Pressable
                                      onPress={() => handleStepPriorGrade(subj, -0.1)}
                                      className="w-8 h-8 rounded-lg bg-[#13171E] items-center justify-center active:bg-white/10"
                                    >
                                      <Minus
                                        size={13}
                                        strokeWidth={2}
                                        color={colors.textPrimary}
                                      />
                                    </Pressable>
                                    <Text className="w-10 text-center font-mono-medium text-sm text-accent">
                                      {record?.overallGrade !== null &&
                                      record?.overallGrade !== undefined
                                        ? record.overallGrade.toFixed(1)
                                        : '—'}
                                    </Text>
                                    <Pressable
                                      onPress={() => handleStepPriorGrade(subj, 0.1)}
                                      className="w-8 h-8 rounded-lg bg-[#13171E] items-center justify-center active:bg-white/10"
                                    >
                                      <Plus
                                        size={13}
                                        strokeWidth={2}
                                        color={colors.textPrimary}
                                      />
                                    </Pressable>
                                  </View>
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
