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
          <SegmentSwitch options={MODE_OPTIONS} value={mode} onChange={setMode} />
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
              {SUBJECT_GRID_ROWS.map((row, rowIdx) => (
                <View key={rowIdx} className="flex-row gap-2">
                  {row.map((subject) => {
                    const active = subject.code === subjectCode;
                    return (
                      <Pressable
                        key={subject.code}
                        onPress={() => setSubjectCode(subject.code)}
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
                      {computedPct.toFixed(1)}%
                    </Text>
                  ) : null}
                </View>

                <View className="bg-[#13171E] rounded-2xl overflow-hidden">
                  {categories.map((cat, idx) => {
                    const active = cat.id === activeCategoryId;
                    return (
                      <View key={cat.id}>
                        <Pressable
                          onPress={() => setSelectedCategoryId(cat.id)}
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
                            {cat.weightPct}%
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
                  placeholder="Mar 24 · 10:00"
                  placeholderTextColor={colors.textDim}
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="bg-[#13171E] rounded-xl px-4 py-3.5 font-mono text-[15px] text-text-primary"
                />

                <View className="bg-[#13171E] rounded-xl p-1 flex-row gap-1">
                  {EFFORT_OPTIONS.map((level) => {
                    const active = effort === level;
                    return (
                      <Pressable
                        key={level}
                        onPress={() => setEffort(level)}
                        className={`flex-1 py-2.5 rounded-lg items-center justify-center ${
                          active ? 'bg-[#1E2532]' : 'active:bg-[#1B212C]'
                        }`}
                      >
                        <Text
                          className={`font-sans-medium text-xs ${
                            active ? 'text-accent' : 'text-text-muted'
                          }`}
                        >
                          {level}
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
          </View>
        </ScrollView>

        {/* Thumb-Zone Save Action */}
        <View className="px-6 pb-4 pt-2">
          <Pressable
            onPress={() => router.back()}
            className="w-full bg-accent rounded-xl py-4 items-center justify-center active:bg-accent-secondary"
          >
            <Text className="font-sans-semibold text-[15px] text-bg">Save</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
