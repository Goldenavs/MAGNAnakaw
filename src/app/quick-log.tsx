import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { EffortLevel, Subject } from '@/db';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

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
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScreenHeader
          title="Log"
          right={
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityLabel="Close"
              className="p-1 active:opacity-60"
            >
              <X size={20} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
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
            {/* 3x2 Borderless Subject Selector */}
            <View className="gap-2">
              {subjectGridRows.map((row, rowIdx) => (
                <View key={rowIdx} className="flex-row gap-2">
                  {row.map((subject) => {
                    const active = subject.id === selectedSubject?.id;
                    return (
                      <Pressable
                        key={subject.id}
                        onPress={() => setSubjectId(subject.id)}
                        className={`flex-1 rounded-xl px-3 py-3 flex-row items-center justify-center gap-2 ${
                          active ? 'bg-[#1E2532]' : 'bg-[#13171E] active:bg-[#1B212C]'
                        }`}
                      >
                        <View
                          style={{ backgroundColor: subject.colorHex }}
                          className="w-1.5 h-1.5 rounded-full"
                        />
                        <Text
                          numberOfLines={1}
                          className={`font-sans-medium text-xs ${
                            active ? 'text-accent' : 'text-text-muted'
                          }`}
                        >
                          {subject.code}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* Mode-Specific Inputs */}
            {mode === 'score' ? (
              <View className="gap-4">
                <TextInput
                  value={scoreTitle}
                  onChangeText={setScoreTitle}
                  placeholder="Assessment title"
                  placeholderTextColor={colors.textDim}
                  className="bg-[#13171E] rounded-xl px-4 py-3.5 font-sans text-[15px] text-text-primary"
                />

                <View className="gap-2">
                  <View className="flex-row gap-2.5">
                    <TextInput
                      value={earned}
                      onChangeText={setEarned}
                      placeholder="Earned"
                      placeholderTextColor={colors.textDim}
                      keyboardType="decimal-pad"
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="flex-1 bg-[#13171E] rounded-xl px-4 py-3.5 font-mono-medium text-[15px] text-text-primary"
                    />
                    <TextInput
                      value={maxScore}
                      onChangeText={setMaxScore}
                      placeholder="Max"
                      placeholderTextColor={colors.textDim}
                      keyboardType="decimal-pad"
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="flex-1 bg-[#13171E] rounded-xl px-4 py-3.5 font-mono-medium text-[15px] text-text-primary"
                    />
                  </View>
                  {computedPct !== null ? (
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="font-mono-medium text-xs text-accent px-1"
                    >
                      {`${computedPct.toFixed(1)}%`}
                    </Text>
                  ) : null}
                </View>

                <View className="bg-[#13171E] rounded-2xl overflow-hidden">
                  {categories.map((cat, idx) => {
                    const active = cat.id === activeComponentId;
                    return (
                      <View key={cat.id}>
                        <Pressable
                          onPress={() => setSelectedComponentId(cat.id)}
                          className={`flex-row items-center justify-between px-4 py-3.5 ${
                            active ? 'bg-[#1E2532]' : 'active:bg-[#1B212C]'
                          }`}
                        >
                          <Text
                            numberOfLines={1}
                            className={`font-sans-medium text-sm flex-1 pr-3 ${
                              active ? 'text-accent' : 'text-text-muted'
                            }`}
                          >
                            {cat.name}
                          </Text>
                          <Text
                            style={{ fontVariant: ['tabular-nums'] }}
                            className={`font-mono text-xs ${
                              active ? 'text-accent' : 'text-text-dim'
                            }`}
                          >
                            {`${cat.weightPercent}%`}
                          </Text>
                        </Pressable>
                        {idx < categories.length - 1 ? (
                          <View className="h-[1px] bg-white/[0.04] mx-4" />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {mode === 'exam' ? (
              <View className="gap-4">
                <TextInput
                  value={examTitle}
                  onChangeText={setExamTitle}
                  placeholder="Exam or deadline title"
                  placeholderTextColor={colors.textDim}
                  className="bg-[#13171E] rounded-xl px-4 py-3.5 font-sans text-[15px] text-text-primary"
                />

                <TextInput
                  value={examDateTime}
                  onChangeText={setExamDateTime}
                  placeholder="2026-03-24 10:00"
                  placeholderTextColor={colors.textDim}
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="bg-[#13171E] rounded-xl px-4 py-3.5 font-mono text-[15px] text-text-primary"
                />

                <View className="bg-[#13171E] rounded-xl p-1 flex-row gap-1">
                  {EFFORT_OPTIONS.map((opt) => {
                    const active = effort === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setEffort(opt.value)}
                        className={`flex-1 py-2.5 rounded-lg items-center justify-center ${
                          active ? 'bg-[#1E2532]' : 'active:bg-[#1B212C]'
                        }`}
                      >
                        <Text
                          className={`font-sans-medium text-xs ${
                            active ? 'text-accent' : 'text-text-muted'
                          }`}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {mode === 'mistake' ? (
              <View className="gap-4">
                <View className="bg-[#13171E] rounded-xl p-1 flex-row gap-1">
                  {SOURCE_OPTIONS.map((src) => {
                    const active = mistakeSource === src;
                    return (
                      <Pressable
                        key={src}
                        onPress={() => setMistakeSource(src)}
                        className={`flex-1 py-2.5 rounded-lg items-center justify-center ${
                          active ? 'bg-[#1E2532]' : 'active:bg-[#1B212C]'
                        }`}
                      >
                        <Text
                          className={`font-sans-medium text-xs ${
                            active ? 'text-accent' : 'text-text-muted'
                          }`}
                        >
                          {src}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View className="gap-2">
                  {ERROR_TAG_ROWS.map((row, rowIdx) => (
                    <View key={rowIdx} className="flex-row gap-2">
                      {row.map((tag) => {
                        const active = errorTag === tag;
                        return (
                          <Pressable
                            key={tag}
                            onPress={() => setErrorTag(tag)}
                            className={`flex-1 py-3 rounded-xl items-center justify-center ${
                              active ? 'bg-[#1E2532]' : 'bg-[#13171E] active:bg-[#1B212C]'
                            }`}
                          >
                            <Text
                              className={`font-sans-medium text-xs ${
                                active ? 'text-accent' : 'text-text-muted'
                              }`}
                            >
                              {tag}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>

                <TextInput
                  value={mistakeSummary}
                  onChangeText={setMistakeSummary}
                  placeholder="What went wrong?"
                  placeholderTextColor={colors.textDim}
                  className="bg-[#13171E] rounded-xl px-4 py-3.5 font-sans text-[15px] text-text-primary"
                />
              </View>
            ) : null}

            {errorMsg ? (
              <Text className="font-sans text-xs text-status-at-risk px-1">
                {errorMsg}
              </Text>
            ) : null}
          </View>
        </ScrollView>

        {/* Thumb-Zone Save Action */}
        <View className="px-6 pb-4 pt-2">
          <Pressable
            onPress={() => void handleSave()}
            className="w-full bg-accent rounded-xl py-4 items-center justify-center active:bg-accent-secondary"
          >
            <Text className="font-sans-semibold text-[15px] text-bg">Save</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
