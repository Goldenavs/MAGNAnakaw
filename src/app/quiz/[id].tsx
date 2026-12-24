import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check, RotateCcw, X } from 'lucide-react-native';
import { Rule } from '@/components/ui/Rule';
import { MOCK_QUIZZES } from '@/data/mockUi';
import { colors } from '@/theme/tokens';

interface QuizQuestion {
  id: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const MOCK_QUESTIONS_BY_QUIZ: Record<string, QuizQuestion[]> = {
  q1: [
    {
      id: 'q1-1',
      prompt:
        'An option yields PHP 200k with probability 0.6 and loses PHP 50k with probability 0.4. What is its Expected Monetary Value (EMV)?',
      options: ['PHP 100,000', 'PHP 120,000', 'PHP 80,000', 'PHP 140,000'],
      correctIndex: 0,
      explanation:
        'EMV = (0.6 × 200,000) + (0.4 × −50,000) = 120,000 − 20,000 = PHP 100,000.',
    },
    {
      id: 'q1-2',
      prompt:
        'In a decision tree, which node type represents a controllable management choice?',
      options: [
        'Chance node (circle)',
        'Decision node (square)',
        'Terminal node (triangle)',
        'Event arc (dashed)',
      ],
      correctIndex: 1,
      explanation:
        'Square nodes represent decision points controlled by the engineer; circles represent uncertain states of nature.',
    },
    {
      id: 'q1-3',
      prompt: 'What is the Expected Value of Perfect Information (EVPI) equal to?',
      options: [
        'EMV under certainty minus best EMV without information',
        'Best EMV divided by total probability',
        'Worst-case payoff minus minimax regret',
        'Sum of all branch probabilities times max payoff',
      ],
      correctIndex: 0,
      explanation:
        'EVPI = EVwPI − max(EMV), setting the upper bound on what to pay for market or technical research.',
    },
    {
      id: 'q1-4',
      prompt:
        'Which criterion selects the alternative that minimizes the maximum possible opportunity loss?',
      options: ['Maximax', 'Maximin', 'Minimax Regret', 'Laplace Equal Likelihood'],
      correctIndex: 2,
      explanation:
        'Minimax Regret constructs a regret table per state of nature and chooses the row with the smallest maximum regret.',
    },
  ],
  q2: [
    {
      id: 'q2-1',
      prompt:
        'What is the time complexity of standard scaled dot-product self-attention with sequence length N?',
      options: ['O(N)', 'O(N log N)', 'O(N²)', 'O(1)'],
      correctIndex: 2,
      explanation:
        'QKᵀ computes pairwise interactions across all N tokens, yielding O(N²) time and memory.',
    },
    {
      id: 'q2-2',
      prompt:
        'Which quantization format reduces FP32 weights to 25% of original RAM footprint?',
      options: ['FP16', 'BF16', 'INT8', 'FP64'],
      correctIndex: 2,
      explanation:
        'INT8 uses 8 bits per parameter vs 32 bits for FP32, reducing weight memory by 4× (to 25%).',
    },
    {
      id: 'q2-3',
      prompt:
        'What is the primary purpose of depthwise separable convolutions in edge vision models?',
      options: [
        'Increase parameter count for deeper gradients',
        'Factorize spatial and channel filtering to cut MACs',
        'Eliminate all activation functions',
        'Replace quantization calibration',
      ],
      correctIndex: 1,
      explanation:
        'Splitting standard conv into depthwise + 1×1 pointwise drastically reduces multiply-accumulate operations.',
    },
  ],
  q3: [
    {
      id: 'q3-1',
      prompt:
        'Which artifact is classified as a primary source for the 1898 Philippine Declaration of Independence?',
      options: [
        'A 2015 university history textbook',
        'The Acta de la Proclamación de Independencia signed in Kawit',
        'A modern documentary script',
        'An encyclopedia entry on Aguinaldo',
      ],
      correctIndex: 1,
      explanation:
        'The original proclamation document created at the time of the event is a direct primary source.',
    },
    {
      id: 'q3-2',
      prompt:
        'Checking the ink chemistry and paper watermark of a 19th-century manuscript is an example of:',
      options: [
        'Internal criticism',
        'External criticism',
        'Historiographical synthesis',
        'Secondary corroboration',
      ],
      correctIndex: 1,
      explanation:
        'External criticism tests physical authenticity and provenance before evaluating content credibility.',
    },
  ],
  q4: [
    {
      id: 'q4-1',
      prompt:
        'Who was the principal sponsor of the Rizal Bill (Senate Bill No. 438) in 1956?',
      options: [
        'Claro M. Recto',
        'Manuel L. Quezon',
        'Sergio Osmeña',
        'Carlos P. Romulo',
      ],
      correctIndex: 0,
      explanation:
        'Senator Claro M. Recto authored and championed the Rizal Bill, later enacted as RA 1425.',
    },
    {
      id: 'q4-2',
      prompt: 'In what year was Noli Me Tangere first published in Berlin?',
      options: ['1882', '1887', '1891', '1896'],
      correctIndex: 1,
      explanation:
        'Noli Me Tangere was printed in Berlin in 1887 with financial assistance from Maximo Viola.',
    },
  ],
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function QuizRunnerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const quiz = useMemo(
    () => MOCK_QUIZZES.find((q) => q.id === id) ?? MOCK_QUIZZES[0],
    [id]
  );

  const questions = useMemo(
    () => MOCK_QUESTIONS_BY_QUIZ[quiz.id] ?? MOCK_QUESTIONS_BY_QUIZ.q1,
    [quiz.id]
  );

  const [index, setIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);

  const finished = index >= questions.length;
  const currentQuestion = finished ? null : questions[index];
  const hasAnswered = selectedIndex !== null;
  const isCorrect =
    currentQuestion !== null && selectedIndex === currentQuestion.correctIndex;

  const progressPct = finished ? 100 : Math.round(((index + 1) / questions.length) * 100);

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
    setIndex(0);
    setSelectedIndex(null);
    setResults([]);
  };

  const correctCount = results.filter(Boolean).length;
  const finalScorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      {/* Top bar */}
      <View className="flex-row items-center justify-between px-4 py-3 gap-3">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityLabel="Back"
          className="w-9 h-9 items-center justify-center border border-border active:bg-surface"
        >
          <ArrowLeft size={17} strokeWidth={1.75} color={colors.textPrimary} />
        </Pressable>

        <View className="flex-1">
          <Text numberOfLines={1} className="font-sans-medium text-sm text-text-primary">
            {quiz.title}
          </Text>
          <Text className="font-mono text-[10px] text-text-muted uppercase mt-0.5">
            {quiz.subjectCode}
          </Text>
        </View>

        <Text className="font-mono-semibold text-xs tracking-wider text-text-primary">
          {finished
            ? `${pad2(questions.length)} / ${pad2(questions.length)}`
            : `${pad2(index + 1)} / ${pad2(questions.length)}`}
        </Text>
      </View>

      {/* 2px progress hairline */}
      <View className="h-[2px] w-full bg-hairline">
        <View
          style={{ width: `${progressPct}%`, backgroundColor: quiz.colorHex }}
          className="h-full"
        />
      </View>

      {finished ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingVertical: 24,
            paddingBottom: 32,
          }}
        >
          <View className="bg-surface border border-border">
            <View style={{ backgroundColor: quiz.colorHex }} className="h-[3px] w-full" />
            <View className="p-6">
              <Text className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                {`${quiz.subjectCode} · RUN COMPLETE`}
              </Text>
              <Text
                style={{
                  color:
                    finalScorePct >= 80
                      ? colors.onTrack
                      : finalScorePct >= 60
                        ? colors.bufferZone
                        : colors.atRisk,
                }}
                className="font-mono-bold text-5xl mt-2"
              >
                {`${finalScorePct}%`}
              </Text>
              <Text className="font-mono text-xs text-text-muted mt-1 uppercase">
                {`${correctCount} / ${questions.length} CORRECT`}
              </Text>

              <Rule className="my-5" />

              {questions.map((q, qIdx) => {
                const passed = results[qIdx];
                return (
                  <View
                    key={q.id}
                    className="flex-row items-center justify-between py-2.5 border-b border-hairline"
                  >
                    <Text className="font-mono text-xs text-text-muted">
                      {`Q${pad2(qIdx + 1)}`}
                    </Text>
                    <Text
                      style={{
                        color: passed ? colors.onTrack : colors.atRisk,
                      }}
                      className="font-mono-semibold text-xs uppercase"
                    >
                      {passed ? 'PASS' : 'MISS'}
                    </Text>
                  </View>
                );
              })}

              <View className="flex-row gap-3 mt-6">
                <Pressable
                  onPress={handleRetry}
                  className="flex-1 flex-row items-center justify-center gap-2 py-3.5 border border-border active:bg-elevated"
                >
                  <RotateCcw size={14} strokeWidth={1.75} color={colors.textPrimary} />
                  <Text className="font-mono-medium text-xs uppercase text-text-primary">
                    Retry
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.back()}
                  className="flex-1 items-center justify-center py-3.5 bg-accent active:bg-accent-secondary"
                >
                  <Text className="font-mono-semibold text-xs uppercase text-bg">
                    Done
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      ) : currentQuestion ? (
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 24,
              paddingBottom: 32,
            }}
          >
            {/* Question prompt */}
            <Text className="font-mono text-[11px] uppercase tracking-wider text-text-dim mb-2">
              {`ITEM ${pad2(index + 1)}`}
            </Text>
            <Text className="font-sans-semibold text-[19px] leading-7 text-text-primary mb-6">
              {currentQuestion.prompt}
            </Text>

            {/* Sharp A / B / C / D grid rows — NO radio circles/pills */}
            <View className="gap-2.5">
              {currentQuestion.options.map((opt, optIdx) => {
                const isSelected = selectedIndex === optIdx;
                const isOptionCorrect = optIdx === currentQuestion.correctIndex;

                let borderColor: string = colors.border;
                let letterBg: string = colors.surface;
                let letterColor: string = colors.textMuted;

                if (hasAnswered) {
                  if (isOptionCorrect) {
                    borderColor = colors.onTrack;
                    letterBg = colors.onTrack;
                    letterColor = colors.background;
                  } else if (isSelected) {
                    borderColor = colors.atRisk;
                    letterBg = colors.atRisk;
                    letterColor = colors.background;
                  }
                }

                return (
                  <Pressable
                    key={OPTION_LETTERS[optIdx]}
                    onPress={() => handleSelectOption(optIdx)}
                    disabled={hasAnswered}
                    style={{ borderColor }}
                    className="flex-row items-stretch border bg-surface active:bg-elevated"
                  >
                    <View
                      style={{ backgroundColor: letterBg }}
                      className="w-11 items-center justify-center border-r border-border"
                    >
                      <Text
                        style={{ color: letterColor }}
                        className="font-mono-semibold text-xs"
                      >
                        {OPTION_LETTERS[optIdx]}
                      </Text>
                    </View>

                    <View className="flex-1 flex-row items-center justify-between px-4 py-3.5">
                      <Text className="flex-1 font-sans text-[15px] leading-5 text-text-primary pr-2">
                        {opt}
                      </Text>
                      {hasAnswered && isOptionCorrect ? (
                        <Check size={16} strokeWidth={2.25} color={colors.onTrack} />
                      ) : null}
                      {hasAnswered && isSelected && !isOptionCorrect ? (
                        <X size={16} strokeWidth={2.25} color={colors.atRisk} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Terse explanation block on reveal */}
            {hasAnswered ? (
              <View
                style={{
                  borderLeftColor: isCorrect ? colors.onTrack : colors.atRisk,
                }}
                className="mt-6 bg-surface border border-border border-l-[3px] px-4 py-3.5"
              >
                <Text
                  style={{
                    color: isCorrect ? colors.onTrack : colors.atRisk,
                  }}
                  className="font-mono-semibold text-[11px] uppercase tracking-wider mb-1"
                >
                  {isCorrect ? 'CORRECT' : 'INCORRECT'}
                </Text>
                <Text className="font-sans text-sm leading-5 text-text-muted">
                  {currentQuestion.explanation}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Next full-width bar */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            className="border-t border-border bg-bg px-5 pt-3"
          >
            <Pressable
              onPress={handleNext}
              disabled={!hasAnswered}
              className={`w-full py-4 items-center justify-center ${
                hasAnswered
                  ? 'bg-accent active:bg-accent-secondary'
                  : 'bg-surface border border-border opacity-50'
              }`}
            >
              <Text
                className={`font-mono-semibold text-xs uppercase tracking-wider ${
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
