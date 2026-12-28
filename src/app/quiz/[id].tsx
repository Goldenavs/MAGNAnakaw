import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check, X } from 'lucide-react-native';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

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

  if (!quiz) {
    return (
      <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg px-6 pt-6">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          className="w-9 h-9 rounded-xl bg-[#13171E] items-center justify-center mb-6"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-sans text-sm text-text-muted">Quiz not found.</Text>
      </View>
    );
  }

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3 gap-3">
        <View className="flex-row items-center gap-3.5 flex-1">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Back"
            className="w-9 h-9 rounded-xl bg-[#13171E] items-center justify-center active:bg-[#1B212C]"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="font-sans-semibold text-[15px] text-text-primary"
            >
              {quiz.title}
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <View
                style={{ backgroundColor: subject?.colorHex ?? colors.accent }}
                className="w-1.5 h-1.5 rounded-full"
              />
              <Text className="font-sans text-xs text-text-muted">
                {subject?.code ?? 'Course'}
              </Text>
            </View>
          </View>
        </View>

        <Text className="font-mono-medium text-sm text-text-muted">
          {questions.length === 0
            ? '0 / 0'
            : finished
              ? `${questions.length} / ${questions.length}`
              : `${index + 1} / ${questions.length}`}
        </Text>
      </View>

      {/* Calm smooth progress bar */}
      <View className="px-6">
        <View className="h-1 w-full rounded-full bg-[#13171E] overflow-hidden">
          <View
            style={{
              width: `${progressPct}%`,
              backgroundColor: subject?.colorHex ?? colors.accent,
            }}
            className="h-full rounded-full opacity-85"
          />
        </View>
      </View>

      {questions.length === 0 ? (
        <View className="flex-1 px-6 justify-center">
          <View className="rounded-3xl bg-[#13171E] p-7">
            <Text className="font-sans-semibold text-lg text-text-primary">
              No questions in this quiz
            </Text>
            <Text className="font-sans text-sm text-text-muted mt-1.5">
              Create a new quiz with questions from the Review tab.
            </Text>
          </View>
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
          <View className="rounded-3xl bg-[#13171E] p-7">
            <Text className="font-sans text-sm text-text-muted">Quiz complete</Text>
            <Text
              style={{
                color:
                  finalScorePct >= 80
                    ? colors.onTrack
                    : finalScorePct >= 60
                      ? colors.bufferZone
                      : colors.atRisk,
              }}
              className="font-mono-semibold text-5xl mt-2"
            >
              {`${finalScorePct}%`}
            </Text>
            <Text className="font-sans text-sm text-text-muted mt-1">
              <Text className="font-mono text-sm text-text-primary">{correctCount}</Text>{' '}
              of{' '}
              <Text className="font-mono text-sm text-text-primary">
                {questions.length}
              </Text>{' '}
              correct
              {attempts.length > 0 ? ` · ${attempts.length} attempts` : ''}
            </Text>

            <View className="mt-7 rounded-2xl bg-[#1B212C]/50 overflow-hidden">
              {questions.map((q, qIdx) => {
                const passed = results[qIdx];
                return (
                  <View
                    key={q.id}
                    className={`flex-row items-center justify-between px-4 py-3 ${
                      qIdx > 0 ? 'border-t border-white/[0.04]' : ''
                    }`}
                  >
                    <Text className="font-sans text-sm text-text-muted">
                      Question{' '}
                      <Text className="font-mono text-xs text-text-muted">
                        {qIdx + 1}
                      </Text>
                    </Text>
                    <Text
                      style={{
                        color: passed ? colors.onTrack : colors.atRisk,
                      }}
                      className="font-sans-medium text-sm"
                    >
                      {passed ? 'Correct' : 'Missed'}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View className="flex-row gap-3 mt-7">
              <Pressable
                onPress={handleRetry}
                className="flex-1 items-center justify-center py-3.5 rounded-xl bg-[#1B212C] active:opacity-80"
              >
                <Text className="font-sans-medium text-sm text-text-primary">Retry</Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                className="flex-1 items-center justify-center py-3.5 rounded-xl bg-accent active:opacity-85"
              >
                <Text className="font-sans-semibold text-sm text-bg">Done</Text>
              </Pressable>
            </View>
          </View>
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
            {/* Calm question text with breathing room */}
            <Text className="font-sans-semibold text-[20px] leading-8 text-text-primary mb-7">
              {currentQuestion.prompt}
            </Text>

            {/* Spacious #13171E rounded-2xl option rows */}
            <View className="gap-3">
              {currentQuestion.options.map((opt, optIdx) => {
                const isSelected = selectedIndex === optIdx;
                const isOptionCorrect = optIdx === currentQuestion.correctIndex;

                let bgColor = '#13171E';
                let letterColor: string = colors.textDim;

                if (hasAnswered) {
                  if (isOptionCorrect) {
                    bgColor = 'rgba(34, 197, 94, 0.14)';
                    letterColor = colors.onTrack;
                  } else if (isSelected) {
                    bgColor = 'rgba(239, 68, 68, 0.14)';
                    letterColor = colors.atRisk;
                  }
                }

                return (
                  <Pressable
                    key={`${currentQuestion.id}-${optIdx}`}
                    onPress={() => handleSelectOption(optIdx)}
                    disabled={hasAnswered}
                    style={{ backgroundColor: bgColor }}
                    className="rounded-2xl px-5 py-4 flex-row items-center gap-4 active:opacity-85"
                  >
                    <Text
                      style={{ color: letterColor }}
                      className="font-mono-medium text-xs w-4"
                    >
                      {OPTION_LETTERS[optIdx] ?? String(optIdx + 1)}
                    </Text>

                    <Text className="flex-1 font-sans text-[15px] leading-6 text-text-primary">
                      {opt}
                    </Text>

                    {hasAnswered && isOptionCorrect ? (
                      <Check size={16} strokeWidth={2} color={colors.onTrack} />
                    ) : null}
                    {hasAnswered && isSelected && !isOptionCorrect ? (
                      <X size={16} strokeWidth={2} color={colors.atRisk} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Quiet explanation */}
            {hasAnswered ? (
              <View className="mt-7 rounded-2xl bg-[#13171E] px-5 py-4">
                <Text
                  style={{
                    color: isCorrect ? colors.onTrack : colors.atRisk,
                  }}
                  className="font-sans-semibold text-sm mb-1"
                >
                  {isCorrect ? 'Correct' : 'Incorrect'}
                </Text>
                {currentQuestion.explanation ? (
                  <Text className="font-sans text-sm leading-6 text-text-muted">
                    {currentQuestion.explanation}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {/* Clean rounded-xl #FF6B00 Next button */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="px-6 pt-3"
          >
            <Pressable
              onPress={handleNext}
              disabled={!hasAnswered}
              className={`w-full py-4 rounded-xl items-center justify-center ${
                hasAnswered ? 'bg-accent active:opacity-85' : 'bg-[#13171E] opacity-50'
              }`}
            >
              <Text
                className={`font-sans-semibold text-[15px] ${
                  hasAnswered ? 'text-bg' : 'text-text-dim'
                }`}
              >
                {index + 1 >= questions.length ? 'Finish' : 'Next'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
