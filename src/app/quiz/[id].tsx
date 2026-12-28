import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ArrowLeft, Check, X } from 'lucide-react-native';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ParsedQuestion {
  id: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string | null;
}

function parseOptions(
  optionsJson: string,
  correctAnswer: string
): {
  options: string[];
  correctIndex: number;
} {
  try {
    const parsed: unknown = JSON.parse(optionsJson);
    if (Array.isArray(parsed)) {
      const options = parsed.map((v) => String(v));
      const idx = options.findIndex((opt) => opt === correctAnswer);
      return { options, correctIndex: idx >= 0 ? idx : 0 };
    }
  } catch {
    // Fallback to single option
  }
  return { options: [correctAnswer], correctIndex: 0 };
}

export default function QuizRunnerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark, palette } = useTheme();

  const quizzes = useAcademicStore((s) => s.quizzes);
  const quizQuestions = useAcademicStore((s) => s.quizQuestions);
  const quizAttempts = useAcademicStore((s) => s.quizAttempts);
  const subjects = useAcademicStore((s) => s.subjects);
  const recordQuizAttempt = useAcademicStore((s) => s.recordQuizAttempt);

  const numericId = Number(id);
  const quiz = useMemo(
    () => quizzes.find((q) => q.id === numericId) ?? null,
    [quizzes, numericId]
  );

  const subject = useMemo(
    () => (quiz ? (subjects.find((s) => s.id === quiz.subjectId) ?? null) : null),
    [quiz, subjects]
  );

  const questions = useMemo<ParsedQuestion[]>(() => {
    if (!quiz) return [];
    return quizQuestions
      .filter((q) => q.quizId === quiz.id)
      .map((q) => {
        const { options, correctIndex } = parseOptions(q.optionsJson, q.correctAnswer);
        return {
          id: q.id,
          prompt: q.question,
          options,
          correctIndex,
          explanation: q.explanation,
        };
      });
  }, [quiz, quizQuestions]);

  const attempts = useMemo(
    () => (quiz ? quizAttempts.filter((a) => a.quizId === quiz.id) : []),
    [quiz, quizAttempts]
  );

  const [index, setIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const recordedRef = useRef(false);

  const finished = questions.length > 0 && index >= questions.length;
  const currentQuestion = !finished && questions.length > 0 ? questions[index] : null;
  const hasAnswered = selectedIndex !== null;
  const isCorrect =
    currentQuestion !== null && selectedIndex === currentQuestion.correctIndex;

  const correctCount = results.filter(Boolean).length;
  const finalScorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  useEffect(() => {
    if (finished && quiz && !recordedRef.current) {
      recordedRef.current = true;
      recordQuizAttempt(quiz.id, finalScorePct);
    }
  }, [finished, quiz, finalScorePct, recordQuizAttempt]);

  const progressPct =
    questions.length === 0
      ? 0
      : finished
        ? 100
        : Math.round(((index + 1) / questions.length) * 100);

  const handleSelectOption = (optIdx: number) => {
    if (hasAnswered || !currentQuestion) return;
    setSelectedIndex(optIdx);
    setResults((prev) => [...prev, optIdx === currentQuestion.correctIndex]);
  };

  const handleNext = () => {
    if (!hasAnswered) return;
    setSelectedIndex(null);
    setIndex((prev) => prev + 1);
  };

  const handleRetry = () => {
    recordedRef.current = false;
    setIndex(0);
    setSelectedIndex(null);
    setResults([]);
  };

  const hardwareKeyStyle = {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
    ...(isDark
      ? {}
      : {
          shadowColor: '#141619',
          shadowOpacity: 0.06,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }),
  };

  const accentKeycapStyle = {
    backgroundColor: palette.accent,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.28)',
  };

  if (!quiz) {
    return (
      <ChassisBackground style={{ paddingTop: insets.top }} className="px-6 pt-6">
        <TactilePressable
          onPress={() => router.back()}
          hitSlop={12}
          scaleTo={0.96}
          style={hardwareKeyStyle}
          className="w-9 h-9 rounded-xl items-center justify-center mb-6"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
        </TactilePressable>
        <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
          Quiz not found.
        </Text>
      </ChassisBackground>
    );
  }

  return (
    <ChassisBackground style={{ paddingTop: insets.top }}>
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3 gap-3">
        <View className="flex-row items-center gap-3.5 flex-1">
          <TactilePressable
            onPress={() => router.back()}
            hitSlop={12}
            scaleTo={0.96}
            accessibilityLabel="Back"
            style={hardwareKeyStyle}
            className="w-9 h-9 rounded-xl items-center justify-center"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
          </TactilePressable>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={{ color: palette.textPrimary }}
              className="font-sans-semibold text-[15px]"
            >
              {quiz.title}
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <LedDot color={subject?.colorHex ?? palette.accent} size={5} />
              <Text style={{ color: palette.textMuted }} className="font-sans text-xs">
                {subject?.code ?? 'Course'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={{ color: palette.textMuted }} className="font-mono-medium text-sm">
          {questions.length === 0
            ? '0 / 0'
            : finished
              ? `${questions.length} / ${questions.length}`
              : `${index + 1} / ${questions.length}`}
        </Text>
      </View>

      {/* Recessed progress bar */}
      <View className="px-6">
        <View
          style={{
            backgroundColor: palette.well,
            borderWidth: 1,
            borderColor: palette.border,
          }}
          className="h-1.5 w-full rounded-full overflow-hidden"
        >
          <View
            style={{
              width: `${progressPct}%`,
              backgroundColor: subject?.colorHex ?? palette.accent,
            }}
            className="h-full rounded-full opacity-90"
          />
        </View>
      </View>

      {questions.length === 0 ? (
        <View className="flex-1 px-6 justify-center">
          <TactileCard noPadding className="rounded-3xl p-7">
            <Text
              style={{ color: palette.textPrimary }}
              className="font-sans-semibold text-lg"
            >
              No questions in this quiz
            </Text>
            <Text
              style={{ color: palette.textMuted }}
              className="font-sans text-sm mt-1.5"
            >
              Create a new quiz with questions from the Review tab.
            </Text>
          </TactileCard>
        </View>
      ) : finished ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingVertical: 32,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeIn.duration(200)}>
            <TactileCard noPadding className="rounded-3xl p-7">
              <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
                Quiz complete
              </Text>
              <Text
                style={{
                  color:
                    finalScorePct >= 80
                      ? palette.onTrack
                      : finalScorePct >= 60
                        ? palette.bufferZone
                        : palette.atRisk,
                }}
                className="font-mono-semibold text-5xl mt-2"
              >
                {`${finalScorePct}%`}
              </Text>
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans text-sm mt-1"
              >
                <Text
                  style={{ color: palette.textPrimary }}
                  className="font-mono text-sm"
                >
                  {correctCount}
                </Text>{' '}
                of{' '}
                <Text
                  style={{ color: palette.textPrimary }}
                  className="font-mono text-sm"
                >
                  {questions.length}
                </Text>{' '}
                correct
                {attempts.length > 0 ? ` · ${attempts.length} attempts` : ''}
              </Text>

              <TactileCard recessed noPadding className="mt-7 overflow-hidden">
                {questions.map((q, qIdx) => {
                  const passed = results[qIdx];
                  return (
                    <View
                      key={q.id}
                      style={{
                        borderTopWidth: qIdx > 0 ? 1 : 0,
                        borderTopColor: palette.hairline,
                      }}
                      className="flex-row items-center justify-between px-4 py-3"
                    >
                      <Text
                        style={{ color: palette.textMuted }}
                        className="font-sans text-sm"
                      >
                        Question{' '}
                        <Text
                          style={{ color: palette.textMuted }}
                          className="font-mono text-xs"
                        >
                          {qIdx + 1}
                        </Text>
                      </Text>
                      <Text
                        style={{
                          color: passed ? palette.onTrack : palette.atRisk,
                        }}
                        className="font-sans-medium text-sm"
                      >
                        {passed ? 'Correct' : 'Missed'}
                      </Text>
                    </View>
                  );
                })}
              </TactileCard>

              <View className="flex-row gap-3 mt-7">
                <TactilePressable
                  onPress={handleRetry}
                  scaleTo={0.97}
                  style={{
                    backgroundColor: palette.elevated,
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderTopColor: palette.specular,
                  }}
                  className="flex-1 items-center justify-center py-3.5 rounded-xl"
                >
                  <Text
                    style={{ color: palette.textPrimary }}
                    className="font-sans-medium text-sm"
                  >
                    Retry
                  </Text>
                </TactilePressable>
                <TactilePressable
                  onPress={() => router.back()}
                  scaleTo={0.97}
                  style={accentKeycapStyle}
                  className="flex-1 items-center justify-center py-3.5 rounded-xl"
                >
                  <Text
                    style={{ color: palette.onAccent }}
                    className="font-sans-semibold text-sm"
                  >
                    Done
                  </Text>
                </TactilePressable>
              </View>
            </TactileCard>
          </Animated.View>
        </ScrollView>
      ) : currentQuestion ? (
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 32,
              paddingBottom: 32,
            }}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View key={currentQuestion.id} entering={FadeIn.duration(180)}>
              {/* Calm question text with breathing room */}
              <Text
                style={{ color: palette.textPrimary }}
                className="font-sans-semibold text-[20px] leading-8 mb-7"
              >
                {currentQuestion.prompt}
              </Text>

              {/* Tactile hardware option blocks */}
              <View className="gap-3">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = selectedIndex === optIdx;
                  const isOptionCorrect = optIdx === currentQuestion.correctIndex;

                  let letterColor: string = palette.textDim;
                  let answeredBg: string | null = null;
                  let answeredBorder: string | null = null;

                  if (hasAnswered) {
                    if (isOptionCorrect) {
                      answeredBg = isDark
                        ? 'rgba(34, 197, 94, 0.14)'
                        : 'rgba(22, 163, 74, 0.12)';
                      answeredBorder = palette.onTrack;
                      letterColor = palette.onTrack;
                    } else if (isSelected) {
                      answeredBg = isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(220, 38, 38, 0.10)';
                      answeredBorder = palette.atRisk;
                      letterColor = palette.atRisk;
                    }
                  }

                  return (
                    <TactilePressable
                      key={`${currentQuestion.id}-${optIdx}`}
                      onPress={() => handleSelectOption(optIdx)}
                      disabled={hasAnswered}
                      scaleTo={0.985}
                      style={{
                        backgroundColor: answeredBg ?? palette.surface,
                        borderWidth: 1,
                        borderColor: answeredBorder ?? palette.border,
                        borderTopColor: answeredBorder ?? palette.specular,
                        ...(isDark || answeredBg
                          ? {}
                          : {
                              shadowColor: '#141619',
                              shadowOpacity: 0.06,
                              shadowRadius: 6,
                              shadowOffset: { width: 0, height: 2 },
                              elevation: 1,
                            }),
                      }}
                      className="rounded-2xl px-5 py-4 flex-row items-center gap-4"
                    >
                      <Text
                        style={{ color: letterColor }}
                        className="font-mono-medium text-xs w-4"
                      >
                        {OPTION_LETTERS[optIdx] ?? String(optIdx + 1)}
                      </Text>

                      <Text
                        style={{ color: palette.textPrimary }}
                        className="flex-1 font-sans text-[15px] leading-6"
                      >
                        {opt}
                      </Text>

                      {hasAnswered && isOptionCorrect ? (
                        <Check size={16} strokeWidth={2} color={palette.onTrack} />
                      ) : null}
                      {hasAnswered && isSelected && !isOptionCorrect ? (
                        <X size={16} strokeWidth={2} color={palette.atRisk} />
                      ) : null}
                    </TactilePressable>
                  );
                })}
              </View>

              {/* Quiet explanation */}
              {hasAnswered ? (
                <Animated.View entering={FadeIn.duration(180)}>
                  <TactileCard noPadding className="mt-7 px-5 py-4">
                    <Text
                      style={{
                        color: isCorrect ? palette.onTrack : palette.atRisk,
                      }}
                      className="font-sans-semibold text-sm mb-1"
                    >
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </Text>
                    {currentQuestion.explanation ? (
                      <Text
                        style={{ color: palette.textMuted }}
                        className="font-sans text-sm leading-6"
                      >
                        {currentQuestion.explanation}
                      </Text>
                    ) : null}
                  </TactileCard>
                </Animated.View>
              ) : null}
            </Animated.View>
          </ScrollView>

          {/* Physical Signal Orange Next / Finish keycap */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="px-6 pt-3"
          >
            <TactilePressable
              onPress={handleNext}
              disabled={!hasAnswered}
              scaleTo={0.98}
              style={
                hasAnswered
                  ? accentKeycapStyle
                  : {
                      backgroundColor: palette.well,
                      borderWidth: 1,
                      borderColor: palette.border,
                      opacity: 0.65,
                    }
              }
              className="w-full py-4 rounded-xl items-center justify-center"
            >
              <Text
                style={{
                  color: hasAnswered ? palette.onAccent : palette.textDim,
                }}
                className="font-sans-semibold text-[15px]"
              >
                {index + 1 >= questions.length ? 'Finish' : 'Next'}
              </Text>
            </TactilePressable>
          </View>
        </View>
      ) : null}
    </ChassisBackground>
  );
}
