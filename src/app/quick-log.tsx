import { useRouter } from 'expo-router';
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
import { Rule } from '@/components/ui/Rule';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_SYLLABUS_BY_SUBJECT,
  type ActiveSubjectUi,
} from '@/data/mockUi';
import { colors } from '@/theme/tokens';

type LogMode = 'score' | 'exam' | 'mistake';
type EffortLevel = 'Light' | 'Medium' | 'Heavy';
type MistakeSource = 'Quiz' | 'Exam' | 'Practice';
type ErrorTag = 'Careless' | 'Concept' | 'Misread' | 'Time';

const MODE_OPTIONS = [
  { value: 'score', label: 'Score' },
  { value: 'exam', label: 'Exam' },
  { value: 'mistake', label: 'Mistake' },
] as const;

const EFFORT_OPTIONS: readonly EffortLevel[] = ['Light', 'Medium', 'Heavy'];
const SOURCE_OPTIONS: readonly MistakeSource[] = ['Quiz', 'Exam', 'Practice'];
const ERROR_TAG_ROWS: readonly (readonly [ErrorTag, ErrorTag])[] = [
  ['Careless', 'Concept'],
  ['Misread', 'Time'],
];

const SUBJECT_GRID_ROWS: [ActiveSubjectUi, ActiveSubjectUi, ActiveSubjectUi][] = [
  [MOCK_ACTIVE_SUBJECTS[0], MOCK_ACTIVE_SUBJECTS[1], MOCK_ACTIVE_SUBJECTS[2]],
  [MOCK_ACTIVE_SUBJECTS[3], MOCK_ACTIVE_SUBJECTS[4], MOCK_ACTIVE_SUBJECTS[5]],
];

const CTA_LABEL: Record<LogMode, string> = {
  score: 'Save Score',
  exam: 'Save Exam',
  mistake: 'Save Mistake',
};

export default function QuickLogModal() {
  const router = useRouter();

  const [mode, setMode] = useState<LogMode>('score');
  const [subjectCode, setSubjectCode] = useState<string>(MOCK_ACTIVE_SUBJECTS[0].code);

  // Score state
  const [scoreTitle, setScoreTitle] = useState('');
  const [earned, setEarned] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Exam state
  const [examTitle, setExamTitle] = useState('');
  const [examDateTime, setExamDateTime] = useState('');
  const [effort, setEffort] = useState<EffortLevel>('Medium');

  // Mistake state
  const [mistakeSource, setMistakeSource] = useState<MistakeSource>('Quiz');
  const [errorTag, setErrorTag] = useState<ErrorTag>('Careless');
  const [mistakeSummary, setMistakeSummary] = useState('');

  const categories = useMemo(
    () => MOCK_SYLLABUS_BY_SUBJECT[subjectCode] ?? MOCK_SYLLABUS_BY_SUBJECT.DEFAULT,
    [subjectCode]
  );

  const activeCategoryId = useMemo(() => {
    if (selectedCategoryId && categories.some((c) => c.id === selectedCategoryId)) {
      return selectedCategoryId;
    }
    return categories[0]?.id ?? '';
  }, [categories, selectedCategoryId]);

  const computedPct = useMemo(() => {
    const e = parseFloat(earned);
    const m = parseFloat(maxScore);
    if (!Number.isFinite(e) || !Number.isFinite(m) || m <= 0) {
      return null;
    }
    return Math.min(999, Math.max(0, (e / m) * 100));
  }, [earned, maxScore]);

  const handleSave = () => {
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
              hitSlop={10}
              accessibilityLabel="Close"
              className="p-1 active:opacity-60"
            >
              <X size={20} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
          }
        />

        <SegmentSwitch options={MODE_OPTIONS} value={mode} onChange={setMode} />

        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'flex-end',
          }}
        >
          {/* Compact 3x2 Subject Hairline Grid */}
          <View className="border-t border-border">
            {SUBJECT_GRID_ROWS.map((row, rowIdx) => (
              <View key={rowIdx} className="flex-row border-b border-border">
                {row.map((subject, colIdx) => {
                  const active = subject.code === subjectCode;
                  return (
                    <View key={subject.code} className="flex-1 flex-row">
                      <Pressable
                        onPress={() => setSubjectCode(subject.code)}
                        className={`flex-1 px-3 py-3 relative ${
                          active ? 'bg-surface' : 'bg-bg active:bg-surface'
                        }`}
                      >
                        {active ? (
                          <View className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
                        ) : null}
                        <View className="flex-row items-center gap-1.5">
                          <View
                            style={{ backgroundColor: subject.colorHex }}
                            className="w-[3px] h-3"
                          />
                          <Text
                            numberOfLines={1}
                            className={`font-mono-semibold text-xs ${
                              active ? 'text-text-primary' : 'text-text-muted'
                            }`}
                          >
                            {subject.code}
                          </Text>
                        </View>
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="font-mono text-[10px] text-text-dim mt-1"
                        >
                          {subject.units.toFixed(0)}u · {subject.official.toFixed(1)}
                        </Text>
                      </Pressable>
                      {colIdx < 2 ? <View className="w-[1px] bg-border" /> : null}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Mode-Specific Inputs */}
          <View className="px-5 py-5 gap-4">
            {mode === 'score' ? (
              <>
                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Title</Text>
                  <TextInput
                    value={scoreTitle}
                    onChangeText={setScoreTitle}
                    placeholder="Quiz 3 — Pipelining"
                    placeholderTextColor={colors.textDim}
                    className="bg-surface border border-border px-3.5 py-3 font-sans text-sm text-text-primary"
                  />
                </View>

                <View className="gap-1.5">
                  <View className="flex-row items-baseline justify-between">
                    <Text className="font-mono text-xs text-text-muted">Score</Text>
                    {computedPct !== null ? (
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="font-mono-semibold text-xs text-accent"
                      >
                        {computedPct.toFixed(1)}%
                      </Text>
                    ) : null}
                  </View>

                  <View className="flex-row items-stretch border border-border bg-surface">
                    <TextInput
                      value={earned}
                      onChangeText={setEarned}
                      placeholder="Earned"
                      placeholderTextColor={colors.textDim}
                      keyboardType="decimal-pad"
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="flex-1 px-3.5 py-3 font-mono-semibold text-base text-text-primary"
                    />
                    <View className="w-[1px] bg-border" />
                    <TextInput
                      value={maxScore}
                      onChangeText={setMaxScore}
                      placeholder="Max"
                      placeholderTextColor={colors.textDim}
                      keyboardType="decimal-pad"
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="flex-1 px-3.5 py-3 font-mono-semibold text-base text-text-primary"
                    />
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Category</Text>
                  <View className="border border-border">
                    {categories.map((cat, idx) => {
                      const active = cat.id === activeCategoryId;
                      return (
                        <View key={cat.id}>
                          <Pressable
                            onPress={() => setSelectedCategoryId(cat.id)}
                            className={`flex-row items-center justify-between px-3.5 py-2.5 relative ${
                              active ? 'bg-surface' : 'bg-bg active:bg-surface'
                            }`}
                          >
                            {active ? (
                              <View className="absolute top-0 bottom-0 left-0 w-[2px] bg-accent" />
                            ) : null}
                            <Text
                              numberOfLines={1}
                              className={`font-sans-medium text-sm flex-1 pr-3 ${
                                active ? 'text-text-primary' : 'text-text-muted'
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
                              {cat.weightPct}%
                            </Text>
                          </Pressable>
                          {idx < categories.length - 1 ? <Rule /> : null}
                        </View>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : null}

            {mode === 'exam' ? (
              <>
                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Title</Text>
                  <TextInput
                    value={examTitle}
                    onChangeText={setExamTitle}
                    placeholder="Midterm Exam — CPM & PERT"
                    placeholderTextColor={colors.textDim}
                    className="bg-surface border border-border px-3.5 py-3 font-sans text-sm text-text-primary"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Date / Time</Text>
                  <TextInput
                    value={examDateTime}
                    onChangeText={setExamDateTime}
                    placeholder="Mar 24 · 10:00"
                    placeholderTextColor={colors.textDim}
                    style={{ fontVariant: ['tabular-nums'] }}
                    className="bg-surface border border-border px-3.5 py-3 font-mono text-sm text-text-primary"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Effort</Text>
                  <View className="flex-row border border-border">
                    {EFFORT_OPTIONS.map((level, idx) => {
                      const active = effort === level;
                      return (
                        <View key={level} className="flex-1 flex-row">
                          <Pressable
                            onPress={() => setEffort(level)}
                            className={`flex-1 py-3 items-center justify-center relative ${
                              active ? 'bg-surface' : 'bg-bg active:bg-surface'
                            }`}
                          >
                            {active ? (
                              <View className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
                            ) : null}
                            <Text
                              className={`font-mono-medium text-xs ${
                                active ? 'text-text-primary' : 'text-text-muted'
                              }`}
                            >
                              {level}
                            </Text>
                          </Pressable>
                          {idx < EFFORT_OPTIONS.length - 1 ? (
                            <View className="w-[1px] bg-border" />
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : null}

            {mode === 'mistake' ? (
              <>
                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Source</Text>
                  <View className="flex-row border border-border">
                    {SOURCE_OPTIONS.map((src, idx) => {
                      const active = mistakeSource === src;
                      return (
                        <View key={src} className="flex-1 flex-row">
                          <Pressable
                            onPress={() => setMistakeSource(src)}
                            className={`flex-1 py-3 items-center justify-center relative ${
                              active ? 'bg-surface' : 'bg-bg active:bg-surface'
                            }`}
                          >
                            {active ? (
                              <View className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
                            ) : null}
                            <Text
                              className={`font-mono-medium text-xs ${
                                active ? 'text-text-primary' : 'text-text-muted'
                              }`}
                            >
                              {src}
                            </Text>
                          </Pressable>
                          {idx < SOURCE_OPTIONS.length - 1 ? (
                            <View className="w-[1px] bg-border" />
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Error Tag</Text>
                  <View className="border-t border-l border-r border-border">
                    {ERROR_TAG_ROWS.map((row, rowIdx) => (
                      <View key={rowIdx} className="flex-row border-b border-border">
                        {row.map((tag, colIdx) => {
                          const active = errorTag === tag;
                          return (
                            <View key={tag} className="flex-1 flex-row">
                              <Pressable
                                onPress={() => setErrorTag(tag)}
                                className={`flex-1 py-3 items-center justify-center relative ${
                                  active ? 'bg-surface' : 'bg-bg active:bg-surface'
                                }`}
                              >
                                {active ? (
                                  <View className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
                                ) : null}
                                <Text
                                  className={`font-mono-medium text-xs ${
                                    active ? 'text-text-primary' : 'text-text-muted'
                                  }`}
                                >
                                  {tag}
                                </Text>
                              </Pressable>
                              {colIdx === 0 ? (
                                <View className="w-[1px] bg-border" />
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="font-mono text-xs text-text-muted">Summary</Text>
                  <TextInput
                    value={mistakeSummary}
                    onChangeText={setMistakeSummary}
                    placeholder="Used ES instead of LS on total slack"
                    placeholderTextColor={colors.textDim}
                    className="bg-surface border border-border px-3.5 py-3 font-sans text-sm text-text-primary"
                  />
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>

        {/* Thumb-Zone Bottom Action Bar */}
        <Pressable
          onPress={handleSave}
          className="w-full bg-accent py-4 items-center justify-center active:bg-accent-secondary"
        >
          <Text className="font-mono-bold text-sm uppercase tracking-wider text-bg">
            {CTA_LABEL[mode]}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
