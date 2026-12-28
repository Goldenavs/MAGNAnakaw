import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Plus } from 'lucide-react-native';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard } from '@/components/ui/TactileCard';
import type { SrsRating } from '@/domain';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

export default function FlashcardsSessionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { subjectCode } = useLocalSearchParams<{ subjectCode: string }>();
  const { isDark, palette } = useTheme();

  const sm2Ratings = useMemo<
    readonly {
      key: SrsRating;
      label: string;
      interval: string;
      tintColor: string;
    }[]
  >(
    () => [
      { key: 'again', label: 'Again', interval: '1d', tintColor: palette.atRisk },
      { key: 'hard', label: 'Hard', interval: '1.2×', tintColor: palette.bufferZone },
      { key: 'good', label: 'Good', interval: 'SM-2', tintColor: palette.onTrack },
      { key: 'easy', label: 'Easy', interval: '1.3×', tintColor: palette.textPrimary },
    ],
    [palette]
  );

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

  const hardwareKeyStyle = (pressed: boolean) => ({
    backgroundColor: pressed ? palette.elevated : palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: pressed ? palette.border : palette.specular,
    ...(isDark
      ? {}
      : {
          shadowColor: '#141619',
          shadowOpacity: pressed ? 0.02 : 0.06,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: pressed ? 0 : 1,
        }),
  });

  const inputStyle = {
    backgroundColor: palette.well,
    borderWidth: 1,
    borderColor: palette.border,
    color: palette.textPrimary,
  };

  const accentKeycapStyle = {
    backgroundColor: palette.accent,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.28)',
  };

  if (!subject) {
    return (
      <View
        style={{ paddingTop: insets.top, backgroundColor: palette.background }}
        className="flex-1 px-6 pt-8"
      >
        <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
          Deck not found.
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{ paddingTop: insets.top, backgroundColor: palette.background }}
      className="flex-1"
    >
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3">
        <View className="flex-row items-center gap-3.5">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Back"
            style={({ pressed }) => hardwareKeyStyle(pressed)}
            className="w-9 h-9 rounded-xl items-center justify-center"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
          </Pressable>
          <View className="flex-row items-center gap-2">
            <LedDot color={subject.colorHex} size={6} />
            <Text
              style={{ color: palette.textPrimary }}
              className="font-sans-semibold text-[15px]"
            >
              {subject.code}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-4">
          <Text style={{ color: palette.textMuted }} className="font-mono-medium text-sm">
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
            <Plus size={15} strokeWidth={2} color={palette.accent} />
            <Text style={{ color: palette.accent }} className="font-sans-medium text-xs">
              Add
            </Text>
          </Pressable>
        </View>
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
            style={{ width: `${progressPct}%`, backgroundColor: subject.colorHex }}
            className="h-full rounded-full opacity-90"
          />
        </View>
      </View>

      {addOpen ? (
        <TactileCard className="mx-6 mt-4 gap-3">
          <TextInput
            value={frontInput}
            onChangeText={setFrontInput}
            placeholder="Question (front)"
            placeholderTextColor={palette.textDim}
            style={inputStyle}
            className="rounded-xl px-3.5 py-2.5 font-sans text-sm"
          />
          <TextInput
            value={backInput}
            onChangeText={setBackInput}
            placeholder="Answer (back)"
            placeholderTextColor={palette.textDim}
            style={inputStyle}
            className="rounded-xl px-3.5 py-2.5 font-sans text-sm"
          />
          <TextInput
            value={hintInput}
            onChangeText={setHintInput}
            placeholder="Hint (optional)"
            placeholderTextColor={palette.textDim}
            style={inputStyle}
            className="rounded-xl px-3.5 py-2.5 font-sans text-xs"
          />
          <View className="flex-row items-center justify-end gap-4 pt-1">
            <Pressable onPress={() => setAddOpen(false)} hitSlop={8}>
              <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleAddCard}
              style={accentKeycapStyle}
              className="px-4 py-2 rounded-xl active:opacity-80"
            >
              <Text
                style={{ color: palette.onAccent }}
                className="font-sans-semibold text-xs"
              >
                Save Card
              </Text>
            </Pressable>
          </View>
        </TactileCard>
      ) : null}

      {cards.length === 0 ? (
        <View className="flex-1 px-6 justify-center">
          <TactileCard noPadding className="rounded-3xl p-7">
            <Text
              style={{ color: palette.textPrimary }}
              className="font-sans-semibold text-lg"
            >
              No flashcards yet
            </Text>
            <Text
              style={{ color: palette.textMuted }}
              className="font-sans text-sm mt-1.5"
            >
              Add your first card for {subject.code} to start SM-2 spaced repetition.
            </Text>
            <Pressable
              onPress={() => setAddOpen(true)}
              style={accentKeycapStyle}
              className="mt-6 py-3.5 rounded-xl items-center justify-center active:opacity-80"
            >
              <Text
                style={{ color: palette.onAccent }}
                className="font-sans-semibold text-sm"
              >
                Add Flashcard
              </Text>
            </Pressable>
          </TactileCard>
        </View>
      ) : finished ? (
        <View className="flex-1 px-6 justify-center">
          <TactileCard noPadding className="rounded-3xl p-7">
            <Text
              style={{ color: palette.textPrimary }}
              className="font-sans-bold text-2xl"
            >
              Session complete
            </Text>
            <Text style={{ color: palette.textMuted }} className="font-sans text-sm mt-1">
              {subject.name} ·{' '}
              <Text style={{ color: palette.textMuted }} className="font-mono text-xs">
                {cards.length}
              </Text>{' '}
              cards
            </Text>

            <View className="flex-row gap-2.5 mt-7">
              {sm2Ratings.map((r) => (
                <TactileCard
                  key={r.key}
                  recessed
                  noPadding
                  className="flex-1 rounded-xl py-3.5 items-center"
                >
                  <Text
                    style={{ color: r.tintColor }}
                    className="font-mono-semibold text-lg"
                  >
                    {counts[r.key]}
                  </Text>
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-xs mt-1"
                  >
                    {r.label}
                  </Text>
                </TactileCard>
              ))}
            </View>

            <View className="flex-row gap-3 mt-7">
              <Pressable
                onPress={handleRestart}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? palette.well : palette.elevated,
                  borderWidth: 1,
                  borderColor: palette.border,
                  borderTopColor: pressed ? palette.border : palette.specular,
                })}
                className="flex-1 items-center justify-center py-3.5 rounded-xl"
              >
                <Text
                  style={{ color: palette.textPrimary }}
                  className="font-sans-medium text-sm"
                >
                  Restart
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                style={accentKeycapStyle}
                className="flex-1 items-center justify-center py-3.5 rounded-xl active:opacity-80"
              >
                <Text
                  style={{ color: palette.onAccent }}
                  className="font-sans-semibold text-sm"
                >
                  Done
                </Text>
              </Pressable>
            </View>
          </TactileCard>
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
            {/* Physical anodized / ceramic index plate */}
            <Pressable
              onPress={() => setFlipped((prev) => !prev)}
              style={({ pressed }) => ({
                backgroundColor: pressed ? palette.elevated : palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                borderTopColor: palette.specular,
                shadowColor: isDark ? '#000000' : '#141619',
                shadowOpacity: isDark ? 0.35 : 0.08,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 6 },
                elevation: 3,
              })}
              className="min-h-[340px] rounded-3xl p-7 justify-between"
            >
              <View className="flex-row items-center justify-between">
                <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                  {flipped ? 'Answer' : 'Question'}
                </Text>
                <LedDot color={flipped ? palette.accent : subject.colorHex} size={5} />
              </View>

              <View className="py-6">
                <Text
                  style={{ color: palette.textPrimary }}
                  className={`${
                    flipped
                      ? 'font-sans text-[18px] leading-7'
                      : 'font-sans-semibold text-[22px] leading-8'
                  }`}
                >
                  {flipped ? currentCard.back : currentCard.front}
                </Text>

                {hintOpen && !flipped && currentCard.hint ? (
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-sm leading-6 mt-5"
                  >
                    {currentCard.hint}
                  </Text>
                ) : null}
              </View>

              <View className="flex-row items-center justify-between">
                <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                  {flipped ? 'Tap to flip back' : 'Tap to reveal'}
                </Text>

                {!flipped && currentCard.hint ? (
                  <Pressable
                    onPress={() => setHintOpen((prev) => !prev)}
                    hitSlop={12}
                    className="py-1"
                  >
                    <Text
                      style={{ color: palette.textMuted }}
                      className="font-sans-medium text-xs"
                    >
                      {hintOpen ? 'Hide hint' : 'Hint'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          </ScrollView>

          {/* 4 tactile SM-2 keycaps */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="px-6 pt-2 flex-row gap-2.5"
          >
            {sm2Ratings.map((rating) => (
              <Pressable
                key={rating.key}
                onPress={() => handleRate(rating.key)}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? palette.well : palette.surface,
                  borderWidth: 1,
                  borderColor: palette.border,
                  borderTopColor: pressed ? palette.border : palette.specular,
                  borderBottomWidth: pressed ? 1 : 2,
                  ...(isDark
                    ? {}
                    : {
                        shadowColor: '#141619',
                        shadowOpacity: pressed ? 0.02 : 0.07,
                        shadowRadius: 5,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: pressed ? 0 : 2,
                      }),
                })}
                className="flex-1 rounded-xl py-3.5 items-center justify-center"
              >
                <Text
                  style={{ color: rating.tintColor }}
                  className="font-sans-medium text-[13px]"
                >
                  {rating.label}
                </Text>
                <Text
                  style={{ color: palette.textDim }}
                  className="font-mono text-[11px] mt-1"
                >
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
