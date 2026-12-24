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
import { PRIOR_TERM_SUBJECTS, type CurriculumSubjectSeed } from '@/data/curriculum';
import { MOCK_ACTIVE_SUBJECTS } from '@/data/mockUi';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { colors } from '@/theme/tokens';

type GradeMode = 'confirmed' | 'projected';
type GradesTab = 'term' | 'solver' | 'baseline';

const TAB_OPTIONS = [
  { value: 'term', label: 'Term' },
  { value: 'solver', label: 'Solver' },
  { value: 'baseline', label: 'Baseline' },
] as const;

const PRIOR_GWA_UNITS = 170.0;
const ACTIVE_GWA_UNITS = 17.0;
const TOTAL_GWA_UNITS = PRIOR_GWA_UNITS + ACTIVE_GWA_UNITS;
const TARGET_CUM_GWA = 4.6;
// 187.0 * 4.60 = 860.20 total quality points; 779.79 prior -> 80.41 active -> 4.73 sem GWA
const PRIOR_QUALITY_POINTS = 779.79;
const REQUIRED_ACTIVE_QP = TOTAL_GWA_UNITS * TARGET_CUM_GWA - PRIOR_QUALITY_POINTS;
const REQUIRED_SEM_GWA = REQUIRED_ACTIVE_QP / ACTIVE_GWA_UNITS;

const INITIAL_SOLVER_GRADES: Record<string, number> = Object.fromEntries(
  MOCK_ACTIVE_SUBJECTS.map((s) => [s.code, s.projected])
);

const INITIAL_LOCKS: Record<string, boolean> = Object.fromEntries(
  MOCK_ACTIVE_SUBJECTS.map((s, idx) => [s.code, idx === 0 || idx === 5])
);

interface PriorTermGroup {
  key: string;
  label: string;
  totalUnits: number;
  subjects: CurriculumSubjectSeed[];
}

function formatSemesterLabel(sem: CurriculumSubjectSeed['semester']): string {
  if (sem === '1st') return '1st Sem';
  if (sem === '2nd') return '2nd Sem';
  return 'Summer';
}

function buildPriorTermGroups(): PriorTermGroup[] {
  const map = new Map<string, PriorTermGroup>();

  for (const subject of PRIOR_TERM_SUBJECTS) {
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
}

const PRIOR_TERM_GROUPS = buildPriorTermGroups();

function mockPriorGrade(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) % 7;
  }
  return Math.min(5.0, 4.3 + hash * 0.1).toFixed(1);
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export default function GradesScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<GradeMode>('confirmed');
  const [activeTab, setActiveTab] = useState<GradesTab>('term');

  const [solverGrades, setSolverGrades] =
    useState<Record<string, number>>(INITIAL_SOLVER_GRADES);
  const [locks, setLocks] = useState<Record<string, boolean>>(INITIAL_LOCKS);

  const [expandedTerms, setExpandedTerms] = useState<Record<string, boolean>>({
    'Y1-1st': true,
    'Y1-2nd': true,
  });
  const [csvNoticeVisible, setCsvNoticeVisible] = useState(false);

  const termSummary = useMemo(() => {
    const activeQp = MOCK_ACTIVE_SUBJECTS.reduce((sum, s) => {
      const grade = mode === 'confirmed' ? s.official : s.projected;
      return sum + grade * s.units;
    }, 0);
    return {
      semGwa: activeQp / ACTIVE_GWA_UNITS,
      cumGwa: (PRIOR_QUALITY_POINTS + activeQp) / TOTAL_GWA_UNITS,
    };
  }, [mode]);

  const solverTelemetry = useMemo(() => {
    let lockedQp = 0;
    let unlockedUnits = 0;
    let simulatedActiveQp = 0;

    for (const s of MOCK_ACTIVE_SUBJECTS) {
      const g = solverGrades[s.code] ?? s.projected;
      simulatedActiveQp += g * s.units;
      if (locks[s.code]) {
        lockedQp += g * s.units;
      } else {
        unlockedUnits += s.units;
      }
    }

    const remainingQp = REQUIRED_ACTIVE_QP - lockedQp;
    const unlockedRequired = unlockedUnits > 0 ? remainingQp / unlockedUnits : null;
    const simCumGwa = (PRIOR_QUALITY_POINTS + simulatedActiveQp) / TOTAL_GWA_UNITS;

    const isImpossible =
      unlockedRequired !== null
        ? unlockedRequired > 5.0
        : simCumGwa < TARGET_CUM_GWA - 0.0001;

    return {
      unlockedUnits,
      unlockedRequired,
      simCumGwa,
      isImpossible,
    };
  }, [solverGrades, locks]);

  const handleToggleLock = (code: string) => {
    setLocks((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const handleStepGrade = (code: string, delta: number) => {
    setSolverGrades((prev) => {
      const current = prev[code] ?? 4.5;
      const next = Math.max(1.0, Math.min(5.0, roundTenth(current + delta)));
      return { ...prev, [code]: next };
    });
    setLocks((prev) => (prev[code] ? prev : { ...prev, [code]: true }));
  };

  const handleResetSolver = () => {
    setSolverGrades(INITIAL_SOLVER_GRADES);
    setLocks(INITIAL_LOCKS);
  };

  const handleToggleTermGroup = (key: string) => {
    setExpandedTerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const baselineTotals = useMemo(() => {
    let gwa = 0;
    let nstp = 0;
    for (const s of PRIOR_TERM_SUBJECTS) {
      if (s.isGwaCounted) gwa += s.totalUnits;
      else nstp += s.totalUnits;
    }
    return { gwa, nstp };
  }, []);

  const headerModeToggle = (
    <Pressable
      onPress={() =>
        setMode((prev) => (prev === 'confirmed' ? 'projected' : 'confirmed'))
      }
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
                  {termSummary.semGwa.toFixed(2)}
                </Text>{' '}
                sem{'  ·  '}
                <Text className="font-mono-semibold text-base text-text-primary">
                  {termSummary.cumGwa.toFixed(2)}
                </Text>{' '}
                cum
              </Text>

              <Text className="font-mono text-xs text-text-dim">
                {ACTIVE_GWA_UNITS.toFixed(0)}u
              </Text>
            </View>

            {/* Soft borderless subject list */}
            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {MOCK_ACTIVE_SUBJECTS.map((s, idx) => {
                const displayGrade = mode === 'confirmed' ? s.official : s.projected;

                return (
                  <View key={s.code}>
                    <Pressable
                      onPress={() => router.push(`/subject/${s.code}` as Href)}
                      className="flex-row items-center justify-between px-5 py-4 active:bg-[#1B212C]"
                    >
                      <View className="flex-row items-start gap-3.5 flex-1 pr-4">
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
                            Mid {s.midterm.toFixed(1)} · Fin {s.finalTerm.toFixed(1)}
                          </Text>
                        </View>
                      </View>

                      <Text
                        className={`font-mono-semibold text-xl ${
                          mode === 'projected' ? 'text-accent' : 'text-text-primary'
                        }`}
                      >
                        {displayGrade.toFixed(1)}
                      </Text>
                    </Pressable>

                    {idx < MOCK_ACTIVE_SUBJECTS.length - 1 ? (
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
                    {TARGET_CUM_GWA.toFixed(2)}
                  </Text>
                </Text>

                <Pressable onPress={handleResetSolver} className="py-0.5 px-1">
                  <Text className="font-sans-medium text-xs text-text-dim">Reset</Text>
                </Pressable>
              </View>

              <View className="flex-row items-baseline gap-3 mt-2.5">
                <Text
                  className={`font-mono-semibold text-4xl ${
                    solverTelemetry.isImpossible
                      ? 'text-status-at-risk'
                      : 'text-text-primary'
                  }`}
                >
                  {solverTelemetry.unlockedRequired === null
                    ? solverTelemetry.simCumGwa.toFixed(2)
                    : solverTelemetry.unlockedRequired > 5.0
                      ? '> 5.00'
                      : solverTelemetry.unlockedRequired <= 1.0
                        ? '≤ 1.00'
                        : solverTelemetry.unlockedRequired.toFixed(2)}
                </Text>

                <Text className="font-sans text-xs text-text-muted">
                  {solverTelemetry.unlockedRequired === null
                    ? 'simulated cum'
                    : `in ${solverTelemetry.unlockedUnits.toFixed(0)}u unlocked`}
                </Text>
              </View>

              {solverTelemetry.isImpossible ? (
                <View className="mt-4 bg-status-at-risk/10 rounded-xl px-4 py-3">
                  <Text className="font-sans-medium text-xs text-status-at-risk">
                    Above 5.00 ceiling — raise a locked grade or unlock a subject
                  </Text>
                </View>
              ) : (
                <Text className="font-sans text-xs text-text-dim mt-3">
                  <Text className="font-mono-medium text-text-muted">
                    {REQUIRED_SEM_GWA.toFixed(2)}
                  </Text>{' '}
                  sem needed · Simulated{' '}
                  <Text className="font-mono-medium text-text-muted">
                    {solverTelemetry.simCumGwa.toFixed(2)}
                  </Text>{' '}
                  cum
                </Text>
              )}
            </View>

            {/* 6 spacious solver rows */}
            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {MOCK_ACTIVE_SUBJECTS.map((s, idx) => {
                const isLocked = Boolean(locks[s.code]);
                const gradeValue = solverGrades[s.code] ?? s.projected;
                const targetForSubject = isLocked
                  ? gradeValue
                  : (solverTelemetry.unlockedRequired ?? gradeValue);
                const neededFinal =
                  (targetForSubject - s.midtermWeight * s.midterm) / s.finalWeight;
                const finalExceedsMax = neededFinal > 5.0;

                return (
                  <View key={s.code}>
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
                              finalExceedsMax ? 'text-status-at-risk' : 'text-text-dim'
                            }`}
                          >
                            Need{' '}
                            <Text className="font-mono-medium">
                              {Math.max(1.0, neededFinal).toFixed(2)}
                            </Text>{' '}
                            final
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row items-center gap-1.5">
                        <Pressable
                          onPress={() => handleStepGrade(s.code, -0.1)}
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
                          onPress={() => handleStepGrade(s.code, 0.1)}
                          accessibilityLabel={`Increase ${s.code} grade`}
                          className="w-9 h-9 rounded-xl bg-[#1B212C] items-center justify-center active:bg-white/10"
                        >
                          <Plus size={14} strokeWidth={2} color={colors.textPrimary} />
                        </Pressable>
                      </View>
                    </View>

                    {idx < MOCK_ACTIVE_SUBJECTS.length - 1 ? (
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
                  {baselineTotals.gwa.toFixed(0)}u
                </Text>{' '}
                GWA{'  ·  '}
                <Text className="font-mono-medium text-text-primary">
                  {baselineTotals.nstp.toFixed(0)}u
                </Text>{' '}
                NSTP
              </Text>

              <Pressable onPress={() => setCsvNoticeVisible((v) => !v)} className="py-1">
                <Text className="font-sans-medium text-sm text-accent">Import CSV</Text>
              </Pressable>
            </View>

            {csvNoticeVisible ? (
              <View className="bg-[#13171E] rounded-2xl px-5 py-3.5 flex-row items-center justify-between">
                <Text className="font-sans text-xs text-text-muted flex-1 pr-3">
                  Select a CSV with code, grade, and units columns
                </Text>
                <Pressable onPress={() => setCsvNoticeVisible(false)}>
                  <Text className="font-sans-medium text-xs text-text-dim">Dismiss</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Calm collapsible term groups */}
            <View className="gap-3.5">
              {PRIOR_TERM_GROUPS.map((group) => {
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
                          {group.totalUnits.toFixed(0)}u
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
                        {group.subjects.map((subj) => (
                          <View key={subj.code}>
                            <View className="h-[1px] bg-white/[0.04] mx-5" />
                            <View className="flex-row items-center justify-between px-5 py-3.5">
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
                                  {mockPriorGrade(subj.code)}
                                </Text>
                              ) : (
                                <Text className="font-sans text-xs text-text-dim">
                                  Non-GWA
                                </Text>
                              )}
                            </View>
                          </View>
                        ))}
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
