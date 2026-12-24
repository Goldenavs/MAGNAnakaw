import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { MOCK_FLASHCARD_DECKS } from '@/data/mockUi';
import { colors } from '@/theme/tokens';

interface MockCard {
  id: string;
  front: string;
  back: string;
  hint: string;
}

type RatingKey = 'again' | 'hard' | 'good' | 'easy';

const SM2_RATINGS: readonly {
  key: RatingKey;
  label: string;
  interval: string;
  tintColor: string;
}[] = [
  { key: 'again', label: 'Again', interval: '10m', tintColor: colors.atRisk },
  { key: 'hard', label: 'Hard', interval: '1d', tintColor: colors.bufferZone },
  { key: 'good', label: 'Good', interval: '4d', tintColor: colors.onTrack },
  { key: 'easy', label: 'Easy', interval: '7d', tintColor: colors.textPrimary },
];

const MOCK_CARDS_BY_SUBJECT: Record<string, MockCard[]> = {
  ES034: [
    {
      id: 'es1',
      front: 'How is Total Float (Slack) calculated for an activity in a CPM network?',
      back: 'Total Float = LS − ES = LF − EF. Activities on the critical path have zero total float.',
      hint: 'Compare Late vs Early boundary times.',
    },
    {
      id: 'es2',
      front: 'State the PERT three-point expected duration formula and variance formula.',
      back: 'te = (a + 4m + b) / 6; Variance σ² = ((b − a) / 6)².',
      hint: 'Most likely time m carries a weight of 4.',
    },
    {
      id: 'es3',
      front: 'Define Expected Monetary Value (EMV) at a chance node in a decision tree.',
      back: 'EMV = Σ (P_i × Payoff_i) across all mutually exclusive states of nature.',
      hint: 'Probability-weighted sum of outcomes.',
    },
    {
      id: 'es4',
      front: 'Which activity should be crashed first when shortening project duration?',
      back: 'The critical-path activity with the lowest crash cost per unit time: (Crash Cost − Normal Cost) / (Normal Time − Crash Time).',
      hint: 'Must lie on the critical path and minimize slope.',
    },
  ],
  SOCSCI031: [
    {
      id: 'ss1',
      front:
        'Differentiate external criticism from internal criticism of a historical source.',
      back: 'External criticism verifies physical authenticity and provenance; internal criticism evaluates truthfulness, bias, and credibility of content.',
      hint: 'Authenticity vs credibility.',
    },
    {
      id: 'ss2',
      front:
        'How does Pardo de Tavera’s account differ from Governor-General Izquierdo’s report?',
      back: 'Pardo de Tavera framed it as a localized labor protest over tribute and polo exemptions; Izquierdo portrayed it as a wider separatist conspiracy.',
      hint: 'Labor mutiny vs nationalist conspiracy.',
    },
    {
      id: 'ss3',
      front: 'Why is Pigafetta’s chronicle classified as a primary source for 1521?',
      back: 'Antonio Pigafetta was an eyewitness chronicler aboard the Magellan expedition who recorded contemporaneous observations.',
      hint: 'Direct eyewitness account.',
    },
  ],
  CPE432: [
    {
      id: 'cp1',
      front:
        'What memory footprint reduction does FP32 to INT8 post-training quantization yield?',
      back: '4× weight memory reduction (32 bits → 8 bits per parameter), with typical throughput gains on integer-SIMD MCUs.',
      hint: 'Compare bit widths: 32 vs 8.',
    },
    {
      id: 'cp2',
      front: 'Why is dot-product attention scaled by 1 / √d_k before softmax?',
      back: 'To prevent large dot-product magnitudes from pushing softmax into regions with vanishing gradients.',
      hint: 'Variance grows linearly with key dimension d_k.',
    },
    {
      id: 'cp3',
      front:
        'What distinguishes Post-Training Quantization (PTQ) from Quantization-Aware Training (QAT)?',
      back: 'PTQ quantizes weights after training using a calibration set; QAT simulates quantization noise during forward/backward passes to recover accuracy.',
      hint: 'Calibration-only vs simulated quantization during training.',
    },
  ],
  RIZAL031: [
    {
      id: 'rz1',
      front: 'What is the core mandate of Republic Act No. 1425 (Rizal Law, 1956)?',
      back: 'Requires all Philippine public and private schools, colleges, and universities to include courses on the life, works, and writings of Jose Rizal, notably unexpurgated editions of Noli and Fili.',
      hint: 'Enacted June 12, 1956.',
    },
    {
      id: 'rz2',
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
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3">
        <View className="flex-row items-center gap-3.5">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Back"
            className="w-9 h-9 rounded-xl bg-[#13171E] items-center justify-center active:bg-[#1B212C]"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>
          <View className="flex-row items-center gap-2">
            <View
              style={{ backgroundColor: deck.colorHex }}
              className="w-1.5 h-1.5 rounded-full"
            />
            <Text className="font-sans-semibold text-[15px] text-text-primary">
              {deck.subjectCode}
            </Text>
          </View>
        </View>

        <Text className="font-mono-medium text-sm text-text-muted">
          {finished
            ? `${cards.length} / ${cards.length}`
            : `${index + 1} / ${cards.length}`}
        </Text>
      </View>

      {/* Calm smooth progress bar */}
      <View className="px-6">
        <View className="h-1 w-full rounded-full bg-[#13171E] overflow-hidden">
          <View
            style={{ width: `${progressPct}%`, backgroundColor: deck.colorHex }}
            className="h-full rounded-full opacity-85"
          />
        </View>
      </View>

      {finished ? (
        <View className="flex-1 px-6 justify-center">
          <View className="rounded-3xl bg-[#13171E] p-7">
            <Text className="font-sans-bold text-2xl text-text-primary">
              Session complete
            </Text>
            <Text className="font-sans text-sm text-text-muted mt-1">
              {deck.subjectName} ·{' '}
              <Text className="font-mono text-xs text-text-muted">{cards.length}</Text>{' '}
              cards
            </Text>

            <View className="flex-row gap-2.5 mt-7">
              {SM2_RATINGS.map((r) => (
                <View
                  key={r.key}
                  className="flex-1 rounded-xl bg-[#1B212C] py-3.5 items-center"
                >
                  <Text
                    style={{ color: r.tintColor }}
                    className="font-mono-semibold text-lg"
                  >
                    {counts[r.key]}
                  </Text>
                  <Text className="font-sans text-xs text-text-muted mt-1">
                    {r.label}
                  </Text>
                </View>
              ))}
            </View>

            <View className="flex-row gap-3 mt-7">
              <Pressable
                onPress={handleRestart}
                className="flex-1 items-center justify-center py-3.5 rounded-xl bg-[#1B212C] active:opacity-80"
              >
                <Text className="font-sans-medium text-sm text-text-primary">
                  Restart
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                className="flex-1 items-center justify-center py-3.5 rounded-xl bg-accent active:opacity-85"
              >
                <Text className="font-sans-semibold text-sm text-bg">Done</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : currentCard ? (
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingVertical: 32,
              flexGrow: 1,
              justifyContent: 'center',
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Floating soft rounded-3xl card */}
            <Pressable
              onPress={() => setFlipped((prev) => !prev)}
              className="min-h-[340px] rounded-3xl bg-[#13171E] p-7 justify-between active:bg-[#1B212C]"
            >
              <Text className="font-sans text-xs text-text-dim">
                {flipped ? 'Answer' : 'Question'}
              </Text>

              <View className="py-6">
                <Text
                  className={`${
                    flipped
                      ? 'font-sans text-[18px] leading-7 text-text-primary'
                      : 'font-sans-semibold text-[22px] leading-8 text-text-primary'
                  }`}
                >
                  {flipped ? currentCard.back : currentCard.front}
                </Text>

                {hintOpen && !flipped ? (
                  <Text className="font-sans text-sm text-text-muted leading-6 mt-5">
                    {currentCard.hint}
                  </Text>
                ) : null}
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-xs text-text-dim">
                  {flipped ? 'Tap to flip back' : 'Tap to reveal'}
                </Text>

                {!flipped ? (
                  <Pressable
                    onPress={() => setHintOpen((prev) => !prev)}
                    hitSlop={12}
                    className="py-1"
                  >
                    <Text className="font-sans-medium text-xs text-text-muted">
                      {hintOpen ? 'Hide hint' : 'Hint'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          </ScrollView>

          {/* Clean 4-button bottom row */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="px-6 pt-2 flex-row gap-2.5"
          >
            {SM2_RATINGS.map((rating) => (
              <Pressable
                key={rating.key}
                onPress={() => handleRate(rating.key)}
                className="flex-1 rounded-xl bg-[#13171E] py-3.5 items-center justify-center active:bg-[#1B212C]"
              >
                <Text
                  style={{ color: rating.tintColor }}
                  className="font-sans-medium text-[13px]"
                >
                  {rating.label}
                </Text>
                <Text className="font-mono text-[11px] text-text-dim mt-1">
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
