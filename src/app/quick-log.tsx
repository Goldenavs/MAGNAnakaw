import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { EffortLevel, Subject } from '@/db';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

type LogMode = 'score' | 'exam' | 'mistake';
type MistakeSource = 'Quiz' | 'Exam' | 'Practice';
type ErrorTag = 'Careless' | 'Concept' | 'Misread' | 'Time';

const MODE_OPTIONS = [
  { value: 'score', label: 'Score' },
  { value: 'exam', label: 'Exam' },
  { value: 'mistake', label: 'Mistake' },
] as const;

const EFFORT_OPTIONS: readonly { value: EffortLevel; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
];

const SOURCE_OPTIONS: readonly MistakeSource[] = ['Quiz', 'Exam', 'Practice'];
const ERROR_TAG_ROWS: readonly (readonly [ErrorTag, ErrorTag])[] = [
  ['Careless', 'Concept'],
  ['Misread', 'Time'],
];

function parseExamDueAt(input: string): string {
  const trimmed = input.trim();
  if (trimmed.length > 0) {
    const direct = Date.parse(trimmed);
    if (Number.isFinite(direct)) {
      return new Date(direct).toISOString();
    }
    const year = new Date().getFullYear();
    const cleaned = trimmed.replace('·', ' ').replace(/\s+/g, ' ');
    const withYear = Date.parse(`${cleaned} ${year}`);
    if (Number.isFinite(withYear)) {
      return new Date(withYear).toISOString();
    }
  }
  return new Date(Date.now() + 3 * 86_400_000).toISOString();
}

export default function QuickLogModal() {
  const router = useRouter();
  const { isDark, palette } = useTheme();
  const params = useLocalSearchParams<{ mode?: string; subject?: string }>();

  const subjects = useAcademicStore((s) => s.subjects);
  const gradingComponents = useAcademicStore((s) => s.gradingComponents);
  const addAssessment = useAcademicStore((s) => s.addAssessment);
  const addEvent = useAcademicStore((s) => s.addEvent);
  const addMistake = useAcademicStore((s) => s.addMistake);

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.isActiveTerm),
    [subjects]
  );

  const initialMode: LogMode =
    params.mode === 'exam' || params.mode === 'mistake' ? params.mode : 'score';

  const [mode, setMode] = useState<LogMode>(initialMode);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Score state
  const [scoreTitle, setScoreTitle] = useState('');
  const [earned, setEarned] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [selectedComponentId, setSelectedComponentId] = useState<number | null>(null);

  // Exam state
  const [examTitle, setExamTitle] = useState('');
  const [examDateTime, setExamDateTime] = useState('');
  const [effort, setEffort] = useState<EffortLevel>('medium');

  // Mistake state
  const [mistakeSource, setMistakeSource] = useState<MistakeSource>('Quiz');
  const [errorTag, setErrorTag] = useState<ErrorTag>('Careless');
  const [mistakeSummary, setMistakeSummary] = useState('');

  const keycapInactiveStyle: ViewStyle = {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
    ...(isDark
      ? {}
      : {
          shadowColor: '#141619',
          shadowOpacity: 0.04,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }),
  };

  const keycapActiveStyle: ViewStyle = {
    backgroundColor: palette.elevated,
    borderWidth: 1,
    borderColor: palette.accent,
    borderTopColor: palette.accent,
  };

  const inputWellStyle: ViewStyle = {
    backgroundColor: palette.well,
    borderWidth: 1,
    borderColor: palette.border,
  };

  const switchThumbStyle: ViewStyle = {
    backgroundColor: isDark ? palette.elevated : palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
    ...(isDark
      ? {}
      : {
          shadowColor: '#141619',
          shadowOpacity: 0.07,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 1,
        }),
  };

  const selectedSubject = useMemo(() => {
    if (subjectId !== null) {
      const chosen = activeSubjects.find((s) => s.id === subjectId);
      if (chosen) return chosen;
    }
    if (typeof params.subject === 'string') {
      const paramCode = params.subject.toUpperCase();
      const match = activeSubjects.find((s) => s.code.toUpperCase() === paramCode);
      if (match) return match;
    }
    return activeSubjects[0] ?? null;
  }, [activeSubjects, params.subject, subjectId]);

  const subjectGridRows = useMemo<Subject[][]>(() => {
    const rows: Subject[][] = [];
    for (let i = 0; i < activeSubjects.length; i += 3) {
      rows.push(activeSubjects.slice(i, i + 3));
    }
    return rows;
  }, [activeSubjects]);

  const categories = useMemo(() => {
    if (!selectedSubject) return [];
    const mid = gradingComponents.filter(
      (c) => c.subjectId === selectedSubject.id && c.term === 'midterm'
    );
    if (mid.length > 0) return mid;
    return gradingComponents.filter((c) => c.subjectId === selectedSubject.id);
  }, [gradingComponents, selectedSubject]);

  const activeComponentId = useMemo(() => {
    if (selectedComponentId && categories.some((c) => c.id === selectedComponentId)) {
      return selectedComponentId;
    }
    return categories[0]?.id ?? null;
  }, [categories, selectedComponentId]);

  const computedPct = useMemo(() => {
    const e = parseFloat(earned);
    const m = parseFloat(maxScore);
    if (!Number.isFinite(e) || !Number.isFinite(m) || m <= 0) {
      return null;
    }
    return Math.min(999, Math.max(0, (e / m) * 100));
  }, [earned, maxScore]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!selectedSubject) {
      setErrorMsg('No active subject selected');
      return;
    }

    if (mode === 'score') {
      const earnedNum = parseFloat(earned);
      const maxNum = parseFloat(maxScore);
      if (!activeComponentId) {
        setErrorMsg('No grading category available');
        return;
      }
      if (!Number.isFinite(earnedNum) || !Number.isFinite(maxNum) || maxNum <= 0) {
        setErrorMsg('Enter valid earned and max scores');
        return;
      }
      addAssessment({
        componentId: activeComponentId,
        title: scoreTitle.trim() || 'Assessment',
        scoreEarned: Math.max(0, earnedNum),
        scoreMax: maxNum,
      });
      router.back();
      return;
    }

    if (mode === 'exam') {
      if (!examTitle.trim()) {
        setErrorMsg('Enter an exam or deadline title');
        return;
      }
      await addEvent({
        subjectId: selectedSubject.id,
        title: examTitle.trim(),
        type: 'exam',
        dueAt: parseExamDueAt(examDateTime),
        effortLevel: effort,
        reminderEnabled: true,
      });
      router.back();
      return;
    }

    if (!mistakeSummary.trim()) {
      setErrorMsg('Describe what went wrong');
      return;
    }
    addMistake({
      subjectId: selectedSubject.id,
      title: mistakeSummary.trim(),
      source: mistakeSource,
      errorTag,
      note: '',
    });
    router.back();
  };

  return (
    <ChassisBackground>
      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <ScreenHeader
            title="Log"
            right={
              <TactilePressable
                onPress={() => router.back()}
                hitSlop={12}
                scaleTo={0.94}
                accessibilityLabel="Close"
                style={keycapInactiveStyle}
                className="w-9 h-9 rounded-xl items-center justify-center"
              >
                <X size={17} strokeWidth={1.75} color={palette.textMuted} />
              </TactilePressable>
            }
          />

          <View className="px-6 pt-1 pb-4">
            <SegmentSwitch
              options={MODE_OPTIONS}
              value={mode}
              onChange={(next) => {
                setMode(next);
                setErrorMsg(null);
              }}
            />
          </View>

          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'flex-end',
              paddingHorizontal: 24,
              paddingBottom: 24,
            }}
          >
            <View className="gap-6">
              {/* 3x2 Physical Keycap Subject Grid */}
              <View className="gap-2">
                {subjectGridRows.map((row, rowIdx) => (
                  <View key={rowIdx} className="flex-row gap-2">
                    {row.map((subject) => {
                      const active = subject.id === selectedSubject?.id;
                      return (
                        <TactilePressable
                          key={subject.id}
                          onPress={() => setSubjectId(subject.id)}
                          scaleTo={0.96}
                          style={active ? keycapActiveStyle : keycapInactiveStyle}
                          className="flex-1 rounded-xl px-3 py-3 flex-row items-center justify-center gap-1.5"
                        >
                          <LedDot color={subject.colorHex} size={5} halo={active} />
                          <Text
                            numberOfLines={1}
                            style={{
                              color: active ? palette.accent : palette.textMuted,
                            }}
                            className="font-sans-medium text-xs"
                          >
                            {subject.code}
                          </Text>
                        </TactilePressable>
                      );
                    })}
                  </View>
                ))}
              </View>

              {/* Mode-Specific Inputs */}
              {mode === 'score' ? (
                <Animated.View entering={FadeIn.duration(120)} className="gap-4">
                  <TextInput
                    value={scoreTitle}
                    onChangeText={setScoreTitle}
                    placeholder="Assessment title"
                    placeholderTextColor={palette.textDim}
                    style={[inputWellStyle, { color: palette.textPrimary }]}
                    className="rounded-xl px-4 py-3.5 font-sans text-[15px]"
                  />

                  <View className="gap-2">
                    <View className="flex-row gap-2.5">
                      <TextInput
                        value={earned}
                        onChangeText={setEarned}
                        placeholder="Earned"
                        placeholderTextColor={palette.textDim}
                        keyboardType="decimal-pad"
                        style={[
                          inputWellStyle,
                          { color: palette.textPrimary, fontVariant: ['tabular-nums'] },
                        ]}
                        className="flex-1 rounded-xl px-4 py-3.5 font-mono-medium text-[15px]"
                      />
                      <TextInput
                        value={maxScore}
                        onChangeText={setMaxScore}
                        placeholder="Max"
                        placeholderTextColor={palette.textDim}
                        keyboardType="decimal-pad"
                        style={[
                          inputWellStyle,
                          { color: palette.textPrimary, fontVariant: ['tabular-nums'] },
                        ]}
                        className="flex-1 rounded-xl px-4 py-3.5 font-mono-medium text-[15px]"
                      />
                    </View>
                    {computedPct !== null ? (
                      <Text
                        style={{ color: palette.accent, fontVariant: ['tabular-nums'] }}
                        className="font-mono-medium text-xs px-1"
                      >
                        {`${computedPct.toFixed(1)}%`}
                      </Text>
                    ) : null}
                  </View>

                  <TactileCard noPadding className="overflow-hidden">
                    {categories.map((cat, idx) => {
                      const active = cat.id === activeComponentId;
                      return (
                        <View key={cat.id}>
                          <TactilePressable
                            onPress={() => setSelectedComponentId(cat.id)}
                            scaleTo={0.99}
                            style={{
                              backgroundColor: active
                                ? isDark
                                  ? palette.elevated
                                  : palette.well
                                : 'transparent',
                            }}
                            className="flex-row items-center justify-between px-4 py-3.5"
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                color: active ? palette.accent : palette.textMuted,
                              }}
                              className="font-sans-medium text-sm flex-1 pr-3"
                            >
                              {cat.name}
                            </Text>
                            <Text
                              style={{
                                color: active ? palette.accent : palette.textDim,
                                fontVariant: ['tabular-nums'],
                              }}
                              className="font-mono text-xs"
                            >
                              {`${cat.weightPercent}%`}
                            </Text>
                          </TactilePressable>
                          {idx < categories.length - 1 ? (
                            <View
                              style={{ height: 1, backgroundColor: palette.hairline }}
                              className="mx-4"
                            />
                          ) : null}
                        </View>
                      );
                    })}
                  </TactileCard>
                </Animated.View>
              ) : null}

              {mode === 'exam' ? (
                <Animated.View entering={FadeIn.duration(120)} className="gap-4">
                  <TextInput
                    value={examTitle}
                    onChangeText={setExamTitle}
                    placeholder="Exam or deadline title"
                    placeholderTextColor={palette.textDim}
                    style={[inputWellStyle, { color: palette.textPrimary }]}
                    className="rounded-xl px-4 py-3.5 font-sans text-[15px]"
                  />

                  <TextInput
                    value={examDateTime}
                    onChangeText={setExamDateTime}
                    placeholder="2026-03-24 10:00"
                    placeholderTextColor={palette.textDim}
                    style={[
                      inputWellStyle,
                      { color: palette.textPrimary, fontVariant: ['tabular-nums'] },
                    ]}
                    className="rounded-xl px-4 py-3.5 font-mono text-[15px]"
                  />

                  <View style={inputWellStyle} className="rounded-xl p-1 flex-row gap-1">
                    {EFFORT_OPTIONS.map((opt) => {
                      const active = effort === opt.value;
                      return (
                        <TactilePressable
                          key={opt.value}
                          onPress={() => setEffort(opt.value)}
                          scaleTo={0.96}
                          style={active ? switchThumbStyle : undefined}
                          className="flex-1 py-2.5 rounded-lg items-center justify-center"
                        >
                          <Text
                            style={{
                              color: active ? palette.accent : palette.textMuted,
                            }}
                            className="font-sans-medium text-xs"
                          >
                            {opt.label}
                          </Text>
                        </TactilePressable>
                      );
                    })}
                  </View>
                </Animated.View>
              ) : null}

              {mode === 'mistake' ? (
                <Animated.View entering={FadeIn.duration(120)} className="gap-4">
                  <View style={inputWellStyle} className="rounded-xl p-1 flex-row gap-1">
                    {SOURCE_OPTIONS.map((src) => {
                      const active = mistakeSource === src;
                      return (
                        <TactilePressable
                          key={src}
                          onPress={() => setMistakeSource(src)}
                          scaleTo={0.96}
                          style={active ? switchThumbStyle : undefined}
                          className="flex-1 py-2.5 rounded-lg items-center justify-center"
                        >
                          <Text
                            style={{
                              color: active ? palette.accent : palette.textMuted,
                            }}
                            className="font-sans-medium text-xs"
                          >
                            {src}
                          </Text>
                        </TactilePressable>
                      );
                    })}
                  </View>

                  <View className="gap-2">
                    {ERROR_TAG_ROWS.map((row, rowIdx) => (
                      <View key={rowIdx} className="flex-row gap-2">
                        {row.map((tag) => {
                          const active = errorTag === tag;
                          return (
                            <TactilePressable
                              key={tag}
                              onPress={() => setErrorTag(tag)}
                              scaleTo={0.96}
                              style={active ? keycapActiveStyle : keycapInactiveStyle}
                              className="flex-1 py-3 rounded-xl items-center justify-center"
                            >
                              <Text
                                style={{
                                  color: active ? palette.accent : palette.textMuted,
                                }}
                                className="font-sans-medium text-xs"
                              >
                                {tag}
                              </Text>
                            </TactilePressable>
                          );
                        })}
                      </View>
                    ))}
                  </View>

                  <TextInput
                    value={mistakeSummary}
                    onChangeText={setMistakeSummary}
                    placeholder="What went wrong?"
                    placeholderTextColor={palette.textDim}
                    style={[inputWellStyle, { color: palette.textPrimary }]}
                    className="rounded-xl px-4 py-3.5 font-sans text-[15px]"
                  />
                </Animated.View>
              ) : null}

              {errorMsg ? (
                <Text
                  style={{ color: palette.atRisk }}
                  className="font-sans text-xs px-1"
                >
                  {errorMsg}
                </Text>
              ) : null}
            </View>
          </ScrollView>

          {/* Signal Orange Physical Keycap CTA */}
          <View className="px-6 pb-4 pt-2">
            <TactilePressable
              onPress={() => void handleSave()}
              scaleTo={0.98}
              style={{
                backgroundColor: palette.accent,
                borderWidth: 1,
                borderColor: palette.accent,
                borderTopColor: 'rgba(255,255,255,0.28)',
                ...(isDark
                  ? {}
                  : {
                      shadowColor: palette.accent,
                      shadowOpacity: 0.25,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 3 },
                      elevation: 3,
                    }),
              }}
              className="w-full rounded-xl py-4 items-center justify-center"
            >
              <Text
                style={{ color: palette.onAccent }}
                className="font-sans-semibold text-[15px]"
              >
                Save
              </Text>
            </TactilePressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ChassisBackground>
  );
}
