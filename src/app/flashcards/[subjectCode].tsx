import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Plus } from 'lucide-react-native';
import type { SrsRating } from '@/domain';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

const SM2_RATINGS: readonly {
  key: SrsRating;
  label: string;
  interval: string;
  tintColor: string;
}[] = [
  { key: 'again', label: 'Again', interval: '1d', tintColor: colors.atRisk },
  { key: 'hard', label: 'Hard', interval: '1.2×', tintColor: colors.bufferZone },
  { key: 'good', label: 'Good', interval: 'SM-2', tintColor: colors.onTrack },
  { key: 'easy', label: 'Easy', interval: '1.3×', tintColor: colors.textPrimary },
];

export default function FlashcardsSessionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { subjectCode } = useLocalSearchParams<{ subjectCode: string }>();

  const subjects = useAcademicStore((s) => s.subjects);
  const flashcards = useAcademicStore((s) => s.flashcards);
  const addFlashcard = useAcademicStore((s) => s.addFlashcard);
  const rateFlashcard = useAcademicStore((s) => s.rateFlashcard);

  const subject = useMemo(() => {
    const normalized = typeof subjectCode === 'string' ? subjectCode.toUpperCase() : '';
    return (
      subjects.find((s) => s.code.toUpperCase() === normalized) ??
      subjects.find((s) => s.isActiveTerm) ??
      subjects[0]
    );
  }, [subjects, subjectCode]);

  const cards = useMemo(() => {
    if (!subject) return [];
    return flashcards.filter((c) => c.subjectId === subject.id);
  }, [flashcards, subject]);

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [counts, setCounts] = useState<Record<SrsRating, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  // Add card inline form
  const [addOpen, setAddOpen] = useState(false);
  const [frontInput, setFrontInput] = useState('');
  const [backInput, setBackInput] = useState('');
  const [hintInput, setHintInput] = useState('');

  const finished = cards.length > 0 && index >= cards.length;
  const currentCard = !finished && cards.length > 0 ? cards[index] : null;
  const progressPct =
    cards.length === 0
      ? 0
      : finished
        ? 100
        : Math.round(((index + 1) / cards.length) * 100);

  const handleRate = (rating: SrsRating) => {
    if (!currentCard) return;
    rateFlashcard(currentCard.id, rating);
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

  const handleAddCard = () => {
    if (!subject || !frontInput.trim() || !backInput.trim()) return;
    addFlashcard({
      subjectId: subject.id,
      front: frontInput.trim(),
      back: backInput.trim(),
      hint: hintInput.trim() || null,
    });
    setFrontInput('');
    setBackInput('');
    setHintInput('');
    setAddOpen(false);
  };

  if (!subject) {
    return (
      <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg px-6 pt-8">
        <Text className="font-sans text-sm text-text-muted">Deck not found.</Text>
      </View>
    );
  }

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
              style={{ backgroundColor: subject.colorHex }}
              className="w-1.5 h-1.5 rounded-full"
            />
            <Text className="font-sans-semibold text-[15px] text-text-primary">
              {subject.code}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-4">
          <Text className="font-mono-medium text-sm text-text-muted">
            {cards.length === 0
              ? '0 / 0'
              : finished
                ? `${cards.length} / ${cards.length}`
                : `${index + 1} / ${cards.length}`}
          </Text>

          <Pressable
            onPress={() => setAddOpen((prev) => !prev)}
            hitSlop={10}
            className="flex-row items-center gap-1 active:opacity-70"
          >
            <Plus size={15} strokeWidth={2} color={colors.accent} />
            <Text className="font-sans-medium text-xs text-accent">Add</Text>
          </Pressable>
        </View>
      </View>

      {/* Calm smooth progress bar */}
      <View className="px-6">
        <View className="h-1 w-full rounded-full bg-[#13171E] overflow-hidden">
          <View
            style={{ width: `${progressPct}%`, backgroundColor: subject.colorHex }}
            className="h-full rounded-full opacity-85"
          />
        </View>
      </View>

      {addOpen ? (
        <View className="mx-6 mt-4 p-4 rounded-2xl bg-[#13171E] gap-3">
          <TextInput
            value={frontInput}
            onChangeText={setFrontInput}
            placeholder="Question (front)"
            placeholderTextColor={colors.textDim}
            className="bg-[#1B212C] rounded-xl px-3.5 py-2.5 font-sans text-sm text-text-primary"
          />
          <TextInput
            value={backInput}
            onChangeText={setBackInput}
            placeholder="Answer (back)"
            placeholderTextColor={colors.textDim}
            className="bg-[#1B212C] rounded-xl px-3.5 py-2.5 font-sans text-sm text-text-primary"
          />
          <TextInput
            value={hintInput}
            onChangeText={setHintInput}
            placeholder="Hint (optional)"
            placeholderTextColor={colors.textDim}
            className="bg-[#1B212C] rounded-xl px-3.5 py-2.5 font-sans text-xs text-text-primary"
          />
          <View className="flex-row items-center justify-end gap-4 pt-1">
            <Pressable onPress={() => setAddOpen(false)} hitSlop={8}>
              <Text className="font-sans text-xs text-text-dim">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleAddCard}
              className="px-4 py-2 rounded-xl bg-accent active:opacity-85"
            >
              <Text className="font-sans-semibold text-xs text-bg">Save Card</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {cards.length === 0 ? (
        <View className="flex-1 px-6 justify-center">
          <View className="rounded-3xl bg-[#13171E] p-7">
            <Text className="font-sans-semibold text-lg text-text-primary">
              No flashcards yet
            </Text>
            <Text className="font-sans text-sm text-text-muted mt-1.5">
              Add your first card for {subject.code} to start SM-2 spaced repetition.
            </Text>
            <Pressable
              onPress={() => setAddOpen(true)}
              className="mt-6 py-3.5 rounded-xl bg-accent items-center justify-center active:opacity-85"
            >
              <Text className="font-sans-semibold text-sm text-bg">Add Flashcard</Text>
            </Pressable>
          </View>
        </View>
      ) : finished ? (
        <View className="flex-1 px-6 justify-center">
          <View className="rounded-3xl bg-[#13171E] p-7">
            <Text className="font-sans-bold text-2xl text-text-primary">
              Session complete
            </Text>
            <Text className="font-sans text-sm text-text-muted mt-1">
              {subject.name} ·{' '}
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

                {hintOpen && !flipped && currentCard.hint ? (
                  <Text className="font-sans text-sm text-text-muted leading-6 mt-5">
                    {currentCard.hint}
                  </Text>
                ) : null}
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-xs text-text-dim">
                  {flipped ? 'Tap to flip back' : 'Tap to reveal'}
                </Text>

                {!flipped && currentCard.hint ? (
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
