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
  RotateCcw,
  Unlock,
  Upload,
} from 'lucide-react-native';
import { PRIOR_TERM_SUBJECTS, type CurriculumSubjectSeed } from '@/data/curriculum';
import { MOCK_ACTIVE_SUBJECTS, type ActiveSubjectUi } from '@/data/mockUi';
import { Rule } from '@/components/ui/Rule';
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
  gwaUnits: number;
  subjects: CurriculumSubjectSeed[];
}

function formatSemesterLabel(sem: CurriculumSubjectSeed['semester']): string {
  if (sem === '1st') return '1ST SEM';
  if (sem === '2nd') return '2ND SEM';
  return 'SUMMER';
}

function buildPriorTermGroups(): PriorTermGroup[] {
  const map = new Map<string, PriorTermGroup>();

  for (const subject of PRIOR_TERM_SUBJECTS) {
    const key = `Y${subject.yearLevel}-${subject.semester}`;
    const existing = map.get(key);
    if (existing) {
      existing.subjects.push(subject);
      existing.totalUnits += subject.totalUnits;
      if (subject.isGwaCounted) {
        existing.gwaUnits += subject.totalUnits;
      }
    } else {
      map.set(key, {
        key,
        label: `YEAR ${subject.yearLevel} · ${formatSemesterLabel(subject.semester)}`,
        totalUnits: subject.totalUnits,
        gwaUnits: subject.isGwaCounted ? subject.totalUnits : 0,
        subjects: [subject],
      });
    }
  }

  return Array.from(map.values());
}

const PRIOR_TERM_GROUPS = buildPriorTermGroups();

function mockPriorGrade(code: string, isGwaCounted: boolean): string {
  if (!isGwaCounted) return 'P';
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) % 7;
  }
  const grade = 4.3 + hash * 0.1;
  return Math.min(5.0, grade).toFixed(1);
}

function statusColor(status: ActiveSubjectUi['status']): string {
  if (status === 'on-track') return colors.onTrack;
  if (status === 'buffer') return colors.bufferZone;
  return colors.atRisk;
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export default function GradesScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<GradeMode>('confirmed');
  const [activeTab, setActiveTab] = useState<GradesTab>('term');

  // Solver local state
  const [solverGrades, setSolverGrades] =
    useState<Record<string, number>>(INITIAL_SOLVER_GRADES);
  const [locks, setLocks] = useState<Record<string, boolean>>(INITIAL_LOCKS);

  // Baseline local state
  const [expandedTerms, setExpandedTerms] = useState<Record<string, boolean>>({
    'Y1-1st': true,
    'Y1-2nd': true,
  });
  const [csvNoticeVisible, setCsvNoticeVisible] = useState(false);

  // Term GWA summary computed from active mode
  const termSummary = useMemo(() => {
    const activeQp = MOCK_ACTIVE_SUBJECTS.reduce((sum, s) => {
      const grade = mode === 'confirmed' ? s.official : s.projected;
      return sum + grade * s.units;
    }, 0);
    const semGwa = activeQp / ACTIVE_GWA_UNITS;
    const cumGwa = (PRIOR_QUALITY_POINTS + activeQp) / TOTAL_GWA_UNITS;
    return {
      semGwa,
      cumGwa,
      units: ACTIVE_GWA_UNITS,
    };
  }, [mode]);

  // Solver telemetry computation
  const solverTelemetry = useMemo(() => {
    let lockedQp = 0;
    let lockedUnits = 0;
    let unlockedUnits = 0;
    let simulatedActiveQp = 0;

    for (const s of MOCK_ACTIVE_SUBJECTS) {
      const g = solverGrades[s.code] ?? s.projected;
      simulatedActiveQp += g * s.units;
      if (locks[s.code]) {
        lockedQp += g * s.units;
        lockedUnits += s.units;
      } else {
        unlockedUnits += s.units;
      }
    }

    const remainingQp = REQUIRED_ACTIVE_QP - lockedQp;
    const unlockedRequired = unlockedUnits > 0 ? remainingQp / unlockedUnits : null;
    const simSemGwa = simulatedActiveQp / ACTIVE_GWA_UNITS;
    const simCumGwa = (PRIOR_QUALITY_POINTS + simulatedActiveQp) / TOTAL_GWA_UNITS;

    const isImpossible =
      unlockedRequired !== null
        ? unlockedRequired > 5.0
        : simCumGwa < TARGET_CUM_GWA - 0.0001;

    return {
      lockedUnits,
      unlockedUnits,
      unlockedRequired,
      simSemGwa,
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
    let total = 0;
    let gwa = 0;
    let nstp = 0;
    for (const s of PRIOR_TERM_SUBJECTS) {
      total += s.totalUnits;
      if (s.isGwaCounted) gwa += s.totalUnits;
      else nstp += s.totalUnits;
    }
    return { total, gwa, nstp };
  }, []);

  const headerModeToggle = (
    <View className="flex-row items-center gap-4">
      <Pressable
        onPress={() => setMode('confirmed')}
        className="pb-1 relative"
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'confirmed' }}
      >
        <Text
          className={`font-mono-semibold text-[11px] uppercase tracking-wider ${
            mode === 'confirmed' ? 'text-text-primary' : 'text-text-dim'
          }`}
        >
          Confirmed
        </Text>
        {mode === 'confirmed' ? (
          <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-text-primary" />
        ) : null}
      </Pressable>

      <Pressable
        onPress={() => setMode('projected')}
        className="pb-1 relative"
        accessibilityRole="button"
        accessibilityState={{ selected: mode === 'projected' }}
      >
        <Text
          className={`font-mono-semibold text-[11px] uppercase tracking-wider ${
            mode === 'projected' ? 'text-accent' : 'text-text-dim'
          }`}
        >
          Projected
        </Text>
        {mode === 'projected' ? (
          <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
        ) : null}
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader title="Grades" right={headerModeToggle} />

      <SegmentSwitch options={TAB_OPTIONS} value={activeTab} onChange={setActiveTab} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'term' ? (
          <View>
            {/* Compact GWA Summary Strip */}
            <View className="flex-row items-stretch bg-surface border-b border-border">
              <View className="flex-1 px-4 py-3.5 border-r border-hairline">
                <Text className="font-mono text-[10px] text-text-dim uppercase tracking-wider">
                  Sem
                </Text>
                <Text
                  className={`font-mono-bold text-2xl mt-0.5 ${
                    mode === 'projected' ? 'text-accent' : 'text-text-primary'
                  }`}
                >
                  {termSummary.semGwa.toFixed(2)}
                </Text>
              </View>

              <View className="flex-1 px-4 py-3.5 border-r border-hairline">
                <Text className="font-mono text-[10px] text-text-dim uppercase tracking-wider">
                  Cum
                </Text>
                <Text
                  className={`font-mono-bold text-2xl mt-0.5 ${
                    termSummary.cumGwa >= TARGET_CUM_GWA
                      ? 'text-status-on-track'
                      : 'text-status-buffer'
                  }`}
                >
                  {termSummary.cumGwa.toFixed(2)}
                </Text>
              </View>

              <View className="px-4 py-3.5 justify-center">
                <Text className="font-mono text-[10px] text-text-dim uppercase tracking-wider">
                  Load
                </Text>
                <Text className="font-mono-bold text-2xl text-text-primary mt-0.5">
                  {termSummary.units.toFixed(1)}u
                </Text>
              </View>
            </View>

            {/* Ledger Column Headers */}
            <View className="flex-row items-center px-5 py-2.5 bg-bg border-b border-border">
              <Text className="flex-1 font-mono text-[10px] text-text-dim uppercase tracking-wider">
                Subject
              </Text>
              <Text className="w-12 text-right font-mono text-[10px] text-text-dim uppercase tracking-wider">
                MID
              </Text>
              <Text className="w-12 text-right font-mono text-[10px] text-text-dim uppercase tracking-wider">
                FIN
              </Text>
              <Text
                className={`w-12 text-right font-mono text-[10px] uppercase tracking-wider ${
                  mode === 'projected' ? 'text-accent' : 'text-text-dim'
                }`}
              >
                {mode === 'projected' ? 'PRJ' : 'OFF'}
              </Text>
              <View className="w-5" />
            </View>

            {/* 6 Active Subject Rows */}
            {MOCK_ACTIVE_SUBJECTS.map((s) => {
              const displayOfficial = mode === 'confirmed' ? s.official : s.projected;

              return (
                <Pressable
                  key={s.code}
                  onPress={() => router.push(`/subject/${s.code}` as Href)}
                  className="flex-row items-center border-b border-hairline bg-bg active:bg-surface"
                >
                  {/* 3px left color rail */}
                  <View
                    style={{ backgroundColor: s.colorHex }}
                    className="w-[3px] self-stretch"
                  />

                  <View className="flex-1 flex-row items-center pl-4 pr-3 py-3.5">
                    <View className="flex-1 pr-2">
                      <View className="flex-row items-baseline gap-2">
                        <Text className="font-mono-semibold text-sm text-text-primary">
                          {s.code}
                        </Text>
                        <Text className="font-mono text-[10px] text-text-dim">
                          {s.units.toFixed(1)}u · {s.weightPct.toFixed(1)}%
                        </Text>
                      </View>
                      <Text
                        numberOfLines={1}
                        className="font-sans text-xs text-text-muted mt-0.5"
                      >
                        {s.name}
                      </Text>
                    </View>

                    <Text className="w-12 text-right font-mono text-sm text-text-muted">
                      {s.midterm.toFixed(1)}
                    </Text>

                    <Text className="w-12 text-right font-mono text-sm text-text-muted">
                      {s.finalTerm.toFixed(1)}
                    </Text>

                    <Text
                      style={{
                        color:
                          mode === 'projected' ? colors.accent : statusColor(s.status),
                      }}
                      className="w-12 text-right font-mono-bold text-sm"
                    >
                      {displayOfficial.toFixed(1)}
                    </Text>

                    <View className="w-5 items-end">
                      <ChevronRight size={14} strokeWidth={1.75} color={colors.textDim} />
                    </View>
                  </View>
                </Pressable>
              );
            })}

            {/* Footer Formula Readout */}
            <View className="px-5 pt-4 flex-row items-center justify-between">
              <Text className="font-mono text-[10px] text-text-dim">
                WEIGHTING · 40% MID / 60% FIN
              </Text>
              <Text className="font-mono text-[10px] text-text-dim">187.0u GWA BASE</Text>
            </View>
          </View>
        ) : null}

        {activeTab === 'solver' ? (
          <View>
            {/* Solver Target & Requirement Readout */}
            <View className="bg-surface border-b border-border px-5 py-4">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="font-mono text-xs text-text-primary">
                  Target{' '}
                  <Text className="font-mono-bold text-text-primary">
                    {TARGET_CUM_GWA.toFixed(2)}
                  </Text>{' '}
                  Cum → Required{' '}
                  <Text className="font-mono-bold text-accent">
                    {REQUIRED_SEM_GWA.toFixed(2)}
                  </Text>{' '}
                  Sem
                </Text>

                <Pressable
                  onPress={handleResetSolver}
                  className="flex-row items-center gap-1 px-2 py-1 border border-border bg-elevated active:bg-bg"
                >
                  <RotateCcw size={11} strokeWidth={1.75} color={colors.textMuted} />
                  <Text className="font-mono text-[10px] text-text-muted uppercase">
                    Reset
                  </Text>
                </Pressable>
              </View>

              {/* Unlocked Requirement Live Readout */}
              <View className="flex-row items-stretch border border-border bg-bg">
                <View className="flex-1 px-3.5 py-2.5 border-r border-hairline">
                  <Text className="font-mono text-[10px] text-text-dim uppercase">
                    Unlocked Min
                  </Text>
                  <Text
                    className={`font-mono-bold text-xl mt-0.5 ${
                      solverTelemetry.isImpossible
                        ? 'text-status-at-risk'
                        : 'text-text-primary'
                    }`}
                  >
                    {solverTelemetry.unlockedRequired === null
                      ? 'ALL LOCKED'
                      : solverTelemetry.unlockedRequired <= 1.0
                        ? '≤ 1.00'
                        : solverTelemetry.unlockedRequired.toFixed(2)}
                  </Text>
                </View>

                <View className="flex-1 px-3.5 py-2.5 border-r border-hairline">
                  <Text className="font-mono text-[10px] text-text-dim uppercase">
                    Sim Sem
                  </Text>
                  <Text className="font-mono-bold text-xl text-text-primary mt-0.5">
                    {solverTelemetry.simSemGwa.toFixed(2)}
                  </Text>
                </View>

                <View className="flex-1 px-3.5 py-2.5">
                  <Text className="font-mono text-[10px] text-text-dim uppercase">
                    Sim Cum
                  </Text>
                  <Text
                    className={`font-mono-bold text-xl mt-0.5 ${
                      solverTelemetry.simCumGwa >= TARGET_CUM_GWA
                        ? 'text-status-on-track'
                        : 'text-status-at-risk'
                    }`}
                  >
                    {solverTelemetry.simCumGwa.toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Impossible Alert or Calibrated Feasibility Bar */}
              {solverTelemetry.isImpossible ? (
                <View className="mt-3 px-3.5 py-2.5 bg-status-at-risk/15 border border-status-at-risk flex-row items-center justify-between">
                  <Text className="font-mono-bold text-xs text-status-at-risk uppercase tracking-wider">
                    IMPOSSIBLE · &gt; 5.00
                  </Text>
                  <Text className="font-mono text-[11px] text-status-at-risk">
                    {solverTelemetry.unlockedRequired !== null
                      ? `Need ${solverTelemetry.unlockedRequired.toFixed(2)} in ${solverTelemetry.unlockedUnits.toFixed(0)}u`
                      : `Short by ${(TARGET_CUM_GWA - solverTelemetry.simCumGwa).toFixed(2)} Cum`}
                  </Text>
                </View>
              ) : (
                <View className="mt-3">
                  <View className="h-2 bg-bg border border-border overflow-hidden">
                    <View
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            ((solverTelemetry.unlockedRequired ??
                              solverTelemetry.simSemGwa) /
                              5.0) *
                              100
                          )
                        )}%`,
                        backgroundColor:
                          (solverTelemetry.unlockedRequired ??
                            solverTelemetry.simSemGwa) > 4.85
                            ? colors.bufferZone
                            : colors.onTrack,
                      }}
                      className="h-full"
                    />
                  </View>
                  <View className="flex-row justify-between mt-1.5">
                    <Text className="font-mono text-[10px] text-text-dim">
                      LOCKED {solverTelemetry.lockedUnits.toFixed(1)}u · OPEN{' '}
                      {solverTelemetry.unlockedUnits.toFixed(1)}u
                    </Text>
                    <Text className="font-mono text-[10px] text-status-on-track uppercase">
                      FEASIBLE · MAX 5.00
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* 6 Solver Subject Rows */}
            {MOCK_ACTIVE_SUBJECTS.map((s) => {
              const isLocked = Boolean(locks[s.code]);
              const gradeValue = solverGrades[s.code] ?? s.projected;
              const targetForSubject = isLocked
                ? gradeValue
                : (solverTelemetry.unlockedRequired ?? gradeValue);
              const neededFinal =
                (targetForSubject - s.midtermWeight * s.midterm) / s.finalWeight;
              const finalExceedsMax = neededFinal > 5.0;

              return (
                <View
                  key={s.code}
                  className="flex-row items-center border-b border-hairline bg-bg"
                >
                  <View
                    style={{ backgroundColor: s.colorHex }}
                    className="w-[3px] self-stretch"
                  />

                  <View className="flex-1 flex-row items-center px-4 py-3.5 gap-3">
                    {/* Lock / Unlock Button */}
                    <Pressable
                      onPress={() => handleToggleLock(s.code)}
                      accessibilityLabel={
                        isLocked ? `Unlock ${s.code}` : `Lock ${s.code}`
                      }
                      className={`w-10 h-10 border items-center justify-center ${
                        isLocked
                          ? 'border-accent bg-accent/10'
                          : 'border-border bg-surface'
                      }`}
                    >
                      {isLocked ? (
                        <Lock size={15} strokeWidth={2} color={colors.accent} />
                      ) : (
                        <Unlock size={15} strokeWidth={1.75} color={colors.textDim} />
                      )}
                    </Pressable>

                    {/* Subject Meta & Post-Midterm Needed Final */}
                    <View className="flex-1">
                      <View className="flex-row items-baseline gap-2">
                        <Text className="font-mono-semibold text-sm text-text-primary">
                          {s.code}
                        </Text>
                        <Text className="font-mono text-[10px] text-text-dim">
                          {s.units.toFixed(1)}u
                        </Text>
                      </View>
                      <Text
                        className={`font-mono text-[11px] mt-1 ${
                          finalExceedsMax ? 'text-status-at-risk' : 'text-text-muted'
                        }`}
                      >
                        Mid {s.midterm.toFixed(1)} → Need{' '}
                        {Math.max(1.0, neededFinal).toFixed(2)} Final
                      </Text>
                    </View>

                    {/* Tactile - / Grade / + 0.1 Stepper */}
                    <View className="flex-row items-center">
                      <Pressable
                        onPress={() => handleStepGrade(s.code, -0.1)}
                        accessibilityLabel={`Decrease ${s.code} grade`}
                        className="w-9 h-9 border border-border bg-elevated items-center justify-center active:bg-surface"
                      >
                        <Minus size={14} strokeWidth={2} color={colors.textPrimary} />
                      </Pressable>

                      <View className="w-12 h-9 border-y border-border bg-surface items-center justify-center">
                        <Text
                          className={`font-mono-bold text-sm ${
                            isLocked ? 'text-accent' : 'text-text-primary'
                          }`}
                        >
                          {gradeValue.toFixed(1)}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => handleStepGrade(s.code, 0.1)}
                        accessibilityLabel={`Increase ${s.code} grade`}
                        className="w-9 h-9 border border-border bg-elevated items-center justify-center active:bg-surface"
                      >
                        <Plus size={14} strokeWidth={2} color={colors.textPrimary} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {activeTab === 'baseline' ? (
          <View>
            {/* Baseline Header Strip */}
            <View className="bg-surface border-b border-border px-5 py-3.5 flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="font-mono-medium text-xs text-text-primary">
                  {baselineTotals.total.toFixed(1)}u Total ·{' '}
                  {baselineTotals.gwa.toFixed(1)}u GWA · {baselineTotals.nstp.toFixed(1)}u
                  NSTP
                </Text>
                <Text className="font-mono text-[10px] text-text-dim mt-1">
                  PRIOR GWA 4.59 · {PRIOR_TERM_SUBJECTS.length} COURSES
                </Text>
              </View>

              <Pressable
                onPress={() => setCsvNoticeVisible((v) => !v)}
                className="flex-row items-center gap-1.5 px-3 py-2 border border-border bg-elevated active:bg-bg"
              >
                <Upload size={12} strokeWidth={2} color={colors.textPrimary} />
                <Text className="font-mono-medium text-[11px] text-text-primary uppercase tracking-wider">
                  Import CSV
                </Text>
              </Pressable>
            </View>

            {csvNoticeVisible ? (
              <View className="px-5 py-2.5 bg-elevated border-b border-border flex-row items-center justify-between">
                <Text className="font-mono text-[11px] text-accent">
                  CSV IMPORT · EXPECTED COLS: CODE, GRADE, UNITS
                </Text>
                <Pressable onPress={() => setCsvNoticeVisible(false)}>
                  <Text className="font-mono text-[10px] text-text-muted uppercase">
                    Close
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* Grouped Prior Terms */}
            {PRIOR_TERM_GROUPS.map((group) => {
              const expanded = Boolean(expandedTerms[group.key]);

              return (
                <View key={group.key}>
                  <Pressable
                    onPress={() => handleToggleTermGroup(group.key)}
                    className="flex-row items-center justify-between px-5 py-3 bg-surface/60 border-b border-border active:bg-surface"
                  >
                    <View className="flex-row items-center gap-2">
                      {expanded ? (
                        <ChevronDown size={14} strokeWidth={2} color={colors.textMuted} />
                      ) : (
                        <ChevronRight size={14} strokeWidth={2} color={colors.textDim} />
                      )}
                      <Text className="font-mono-semibold text-xs text-text-primary tracking-wider">
                        {group.label}
                      </Text>
                    </View>

                    <Text className="font-mono text-[11px] text-text-muted">
                      {group.totalUnits.toFixed(1)}u
                      {group.gwaUnits !== group.totalUnits
                        ? ` (${group.gwaUnits.toFixed(1)}u GWA)`
                        : ''}
                    </Text>
                  </Pressable>

                  {expanded ? (
                    <View className="bg-bg">
                      {group.subjects.map((subj) => {
                        const gradeStr = mockPriorGrade(subj.code, subj.isGwaCounted);
                        return (
                          <View
                            key={subj.code}
                            className="flex-row items-center px-5 py-2.5 border-b border-hairline"
                          >
                            <View className="flex-1 pr-3">
                              <View className="flex-row items-center gap-2">
                                <Text
                                  className={`font-mono-medium text-xs ${
                                    subj.isGwaCounted
                                      ? 'text-text-primary'
                                      : 'text-text-dim'
                                  }`}
                                >
                                  {subj.code}
                                </Text>
                                {!subj.isGwaCounted ? (
                                  <Text className="font-mono text-[10px] text-text-dim tracking-wider uppercase">
                                    NON-GWA
                                  </Text>
                                ) : null}
                              </View>
                              <Text
                                numberOfLines={1}
                                className={`font-sans text-xs mt-0.5 ${
                                  subj.isGwaCounted ? 'text-text-muted' : 'text-text-dim'
                                }`}
                              >
                                {subj.name}
                              </Text>
                            </View>

                            <Text className="w-12 text-right font-mono text-xs text-text-dim">
                              {subj.totalUnits.toFixed(1)}u
                            </Text>

                            <Text
                              className={`w-10 text-right font-mono-semibold text-xs ${
                                subj.isGwaCounted ? 'text-text-primary' : 'text-text-dim'
                              }`}
                            >
                              {gradeStr}
                            </Text>
                          </View>
                        );
                      })}
                      <Rule />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
