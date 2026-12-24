import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Eye, EyeOff, RotateCcw } from 'lucide-react-native';
import { Rule } from '@/components/ui/Rule';
import { MOCK_FLASHCARD_DECKS } from '@/data/mockUi';
import { colors } from '@/theme/tokens';

interface MockCard {
  id: string;
  front: string;
  back: string;
  hint: string;
  topic: string;
}

type RatingKey = 'again' | 'hard' | 'good' | 'easy';

const SM2_RATINGS: readonly {
  key: RatingKey;
  label: string;
  interval: string;
  accentColor: string;
}[] = [
  { key: 'again', label: 'Again', interval: '10m', accentColor: colors.atRisk },
  { key: 'hard', label: 'Hard', interval: '1d', accentColor: colors.bufferZone },
  { key: 'good', label: 'Good', interval: '4d', accentColor: colors.onTrack },
  { key: 'easy', label: 'Easy', interval: '7d', accentColor: colors.accent },
];

const MOCK_CARDS_BY_SUBJECT: Record<string, MockCard[]> = {
  ES034: [
    {
      id: 'es1',
      topic: 'CPM · Slack',
      front: 'How is Total Float (Slack) calculated for an activity in a CPM network?',
      back: 'Total Float = LS − ES = LF − EF. Activities on the critical path have zero total float.',
      hint: 'Compare Late vs Early boundary times.',
    },
    {
      id: 'es2',
      topic: 'PERT · Expected Time',
      front: 'State the PERT three-point expected duration formula and variance formula.',
      back: 'te = (a + 4m + b) / 6; Variance σ² = ((b − a) / 6)².',
      hint: 'Most likely time m carries a weight of 4.',
    },
    {
      id: 'es3',
      topic: 'Decision Analysis',
      front: 'Define Expected Monetary Value (EMV) at a chance node in a decision tree.',
      back: 'EMV = Σ (P_i × Payoff_i) across all mutually exclusive states of nature.',
      hint: 'Probability-weighted sum of outcomes.',
    },
    {
      id: 'es4',
      topic: 'Crashing',
      front: 'Which activity should be crashed first when shortening project duration?',
      back: 'The critical-path activity with the lowest crash cost per unit time: (Crash Cost − Normal Cost) / (Normal Time − Crash Time).',
      hint: 'Must lie on the critical path and minimize slope.',
    },
  ],
  SOCSCI031: [
    {
      id: 'ss1',
      topic: 'Historiography',
      front:
        'Differentiate external criticism from internal criticism of a historical source.',
      back: 'External criticism verifies physical authenticity and provenance; internal criticism evaluates truthfulness, bias, and credibility of content.',
      hint: 'Authenticity vs credibility.',
    },
    {
      id: 'ss2',
      topic: '1872 Cavite Mutiny',
      front:
        'How does Pardo de Tavera’s account differ from Governor-General Izquierdo’s report?',
      back: 'Pardo de Tavera framed it as a localized labor protest over tribute and polo exemptions; Izquierdo portrayed it as a wider separatist conspiracy.',
      hint: 'Labor mutiny vs nationalist conspiracy.',
    },
    {
      id: 'ss3',
      topic: 'Primary Sources',
      front: 'Why is Pigafetta’s chronicle classified as a primary source for 1521?',
      back: 'Antonio Pigafetta was an eyewitness chronicler aboard the Magellan expedition who recorded contemporaneous observations.',
      hint: 'Direct eyewitness account.',
    },
  ],
  CPE432: [
    {
      id: 'cp1',
      topic: 'TinyML · Quantization',
      front:
        'What memory footprint reduction does FP32 to INT8 post-training quantization yield?',
      back: '4× weight memory reduction (32 bits → 8 bits per parameter), with typical throughput gains on integer-SIMD MCUs.',
      hint: 'Compare bit widths: 32 vs 8.',
    },
    {
      id: 'cp2',
      topic: 'Transformers',
      front: 'Why is dot-product attention scaled by 1 / √d_k before softmax?',
      back: 'To prevent large dot-product magnitudes from pushing softmax into regions with vanishing gradients.',
      hint: 'Variance grows linearly with key dimension d_k.',
    },
    {
      id: 'cp3',
      topic: 'Edge Deployment',
      front:
        'What distinguishes Post-Training Quantization (PTQ) from Quantization-Aware Training (QAT)?',
      back: 'PTQ quantizes weights after training using a calibration set; QAT simulates quantization noise during forward/backward passes to recover accuracy.',
      hint: 'Calibration-only vs simulated quantization during training.',
    },
  ],
  RIZAL031: [
    {
      id: 'rz1',
      topic: 'RA 1425',
      front: 'What is the core mandate of Republic Act No. 1425 (Rizal Law, 1956)?',
      back: 'Requires all Philippine public and private schools, colleges, and universities to include courses on the life, works, and writings of Jose Rizal, notably unexpurgated editions of Noli and Fili.',
      hint: 'Enacted June 12, 1956.',
    },
    {
      id: 'rz2',
      topic: '19th Century',
      front: 'How did the opening of the Suez Canal in 1869 affect the Ilustrado class?',
      back: 'Shortened travel between Manila and Europe, accelerating trade, liberal ideas, and Filipino students studying in Spain.',
      hint: 'Travel time dropped from months to ~30 days.',
    },
  ],
};

export default function FlashcardsSessionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { subjectCode } = useLocalSearchParams<{ subjectCode: string }>();

  const deck = useMemo(
    () =>
      MOCK_FLASHCARD_DECKS.find((d) => d.subjectCode === subjectCode) ??
      MOCK_FLASHCARD_DECKS[0],
    [subjectCode]
  );

  const cards = useMemo(
    () => MOCK_CARDS_BY_SUBJECT[deck.subjectCode] ?? MOCK_CARDS_BY_SUBJECT.ES034,
    [deck.subjectCode]
  );

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [counts, setCounts] = useState<Record<RatingKey, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  const finished = index >= cards.length;
  const currentCard = finished ? null : cards[index];
  const progressPct = finished ? 100 : Math.round(((index + 1) / cards.length) * 100);

  const handleRate = (rating: RatingKey) => {
    setCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
    setFlipped(false);
    setHintOpen(false);
    setIndex((prev) => prev + 1);
  };

  const handleRestart = () => {
    setIndex(0);
    setFlipped(false);
    setHintOpen(false);
    setCounts({ again: 0, hard: 0, good: 0, easy: 0 });
  };

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      {/* Top bar */}
      <View className="flex-row items-center justify-between px-4 py-3">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityLabel="Back"
            className="w-9 h-9 items-center justify-center border border-border active:bg-surface"
          >
            <ArrowLeft size={17} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>
          <View>
            <Text className="font-mono-semibold text-sm tracking-wider text-text-primary">
              {deck.subjectCode}
            </Text>
            <Text
              numberOfLines={1}
              className="font-sans text-xs text-text-muted max-w-[190px]"
            >
              {deck.subjectName}
            </Text>
          </View>
        </View>

        <Text className="font-mono-semibold text-xs tracking-wider text-text-primary">
          {finished
            ? `${cards.length} / ${cards.length}`
            : `${index + 1} / ${cards.length}`}
        </Text>
      </View>

      {/* 2px top progress hairline */}
      <View className="h-[2px] w-full bg-hairline">
        <View
          style={{ width: `${progressPct}%`, backgroundColor: deck.colorHex }}
          className="h-full"
        />
      </View>

      {finished ? (
        <View className="flex-1 px-5 justify-center">
          <View className="bg-surface border border-border">
            <View style={{ backgroundColor: deck.colorHex }} className="h-[3px] w-full" />
            <View className="p-6">
              <Text className="font-display text-2xl text-text-primary">
                Session Complete
              </Text>
              <Text className="font-mono text-xs text-text-muted mt-1 uppercase">
                {`${deck.subjectCode} · ${cards.length} CARDS REVIEWED`}
              </Text>

              <View className="flex-row border border-border mt-6">
                {SM2_RATINGS.map((r, i) => (
                  <View
                    key={r.key}
                    className={`flex-1 py-3 items-center ${
                      i > 0 ? 'border-l border-border' : ''
                    }`}
                  >
                    <Text
                      style={{ color: r.accentColor }}
                      className="font-mono-semibold text-lg"
                    >
                      {counts[r.key]}
                    </Text>
                    <Text className="font-mono text-[10px] uppercase text-text-muted mt-0.5">
                      {r.label}
                    </Text>
                  </View>
                ))}
              </View>

              <View className="flex-row gap-3 mt-6">
                <Pressable
                  onPress={handleRestart}
                  className="flex-1 flex-row items-center justify-center gap-2 py-3.5 border border-border active:bg-elevated"
                >
                  <RotateCcw size={14} strokeWidth={1.75} color={colors.textPrimary} />
                  <Text className="font-mono-medium text-xs uppercase text-text-primary">
                    Restart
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
        </View>
      ) : currentCard ? (
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingVertical: 24,
              flexGrow: 1,
              justifyContent: 'center',
            }}
          >
            {/* Full-canvas architectural flashcard */}
            <Pressable
              onPress={() => setFlipped((prev) => !prev)}
              className="min-h-[340px] bg-surface border border-border justify-between active:bg-elevated"
            >
              {/* 3px top subject accent */}
              <View
                style={{ backgroundColor: deck.colorHex }}
                className="h-[3px] w-full"
              />

              {/* Card top metadata bar */}
              <View className="flex-row items-center justify-between px-5 pt-4 pb-3 border-b border-hairline">
                <Text className="font-mono-semibold text-[11px] uppercase tracking-wider text-text-primary">
                  {flipped ? 'Back' : 'Front'}
                </Text>
                <Text className="font-mono text-[11px] text-text-dim uppercase">
                  {currentCard.topic}
                </Text>
              </View>

              {/* Card main content */}
              <View className="flex-1 px-6 py-8 justify-center">
                <Text
                  className={`${
                    flipped
                      ? 'font-sans text-[17px] leading-7 text-text-primary'
                      : 'font-sans-semibold text-[21px] leading-8 text-text-primary'
                  }`}
                >
                  {flipped ? currentCard.back : currentCard.front}
                </Text>

                {hintOpen && !flipped ? (
                  <View className="mt-6 pl-3 border-l-2 border-accent">
                    <Text className="font-mono text-xs text-text-muted leading-5">
                      {currentCard.hint}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Card bottom interaction bar */}
              <View className="flex-row items-center justify-between px-5 py-3 border-t border-hairline">
                <Text className="font-mono text-[10px] uppercase tracking-wider text-text-dim">
                  {flipped ? 'TAP TO VIEW FRONT' : 'TAP CARD TO REVEAL'}
                </Text>

                {!flipped ? (
                  <Pressable
                    onPress={() => setHintOpen((prev) => !prev)}
                    hitSlop={8}
                    className="flex-row items-center gap-1.5 px-2.5 py-1 border border-border active:bg-bg"
                  >
                    {hintOpen ? (
                      <EyeOff size={12} strokeWidth={1.75} color={colors.accent} />
                    ) : (
                      <Eye size={12} strokeWidth={1.75} color={colors.textMuted} />
                    )}
                    <Text className="font-mono text-[10px] uppercase text-text-primary">
                      {hintOpen ? 'Hide Hint' : 'Hint'}
                    </Text>
                  </Pressable>
                ) : (
                  <Text className="font-mono text-[10px] uppercase text-accent">
                    RATE BELOW
                  </Text>
                )}
              </View>
            </Pressable>
          </ScrollView>

          <Rule strong />

          {/* Thumb-zone 4-column SM-2 rating bar */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 10) }}
            className="bg-bg flex-row"
          >
            {SM2_RATINGS.map((rating, idx) => (
              <Pressable
                key={rating.key}
                onPress={() => handleRate(rating.key)}
                className={`flex-1 py-4 items-center justify-center active:bg-surface ${
                  idx > 0 ? 'border-l border-border' : ''
                }`}
              >
                <Text
                  style={{ color: rating.accentColor }}
                  className="font-mono-semibold text-xs uppercase tracking-wider"
                >
                  {rating.label}
                </Text>
                <Text className="font-mono text-[11px] text-text-muted mt-1">
                  {rating.interval}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
