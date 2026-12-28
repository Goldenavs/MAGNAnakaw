import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  LinearTransition,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { ArrowLeft, Plus } from 'lucide-react-native';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import type { SrsRating } from '@/domain';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

const FLIP_SPRING = {
  damping: 20,
  stiffness: 220,
} as const;

const FORM_LAYOUT_TRANSITION = LinearTransition.springify().damping(22).stiffness(240);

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

  // 3D card flip shared value (0 = question face, 1 = answer face)
  const flipProgress = useSharedValue(0);

  const frontFaceStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(flipProgress.value, [0, 1], [0, 180]);
    return {
      opacity: flipProgress.value < 0.5 ? 1 : 0,
      backfaceVisibility: 'hidden',
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
    };
  });

  const backFaceStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(flipProgress.value, [0, 1], [180, 360]);
    return {
      opacity: flipProgress.value >= 0.5 ? 1 : 0,
      backfaceVisibility: 'hidden',
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
    };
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

  const handleToggleFlip = () => {
    const next = !flipped;
    setFlipped(next);
    flipProgress.set(withSpring(next ? 1 : 0, FLIP_SPRING));
  };

  const handleRate = (rating: SrsRating) => {
    if (!currentCard) return;
    rateFlashcard(currentCard.id, rating);
    setCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
    setFlipped(false);
    setHintOpen(false);
    flipProgress.set(0);
    setIndex((prev) => prev + 1);
  };

  const handleRestart = () => {
    setIndex(0);
    setFlipped(false);
    setHintOpen(false);
    flipProgress.set(0);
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

  const indexPlateSurfaceStyle = {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderTopColor: palette.specular,
    shadowColor: isDark ? '#000000' : '#141619',
    shadowOpacity: isDark ? 0.35 : 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  };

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
      <ChassisBackground style={{ paddingTop: insets.top }} className="px-6 pt-8">
        <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
          Deck not found.
        </Text>
      </ChassisBackground>
    );
  }

  return (
    <ChassisBackground style={{ paddingTop: insets.top }}>
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3">
        <View className="flex-row items-center gap-3.5">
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
        <Animated.View entering={FadeIn.duration(180)} layout={FORM_LAYOUT_TRANSITION}>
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
              <TactilePressable
                onPress={handleAddCard}
                scaleTo={0.97}
                style={accentKeycapStyle}
                className="px-4 py-2 rounded-xl"
              >
                <Text
                  style={{ color: palette.onAccent }}
                  className="font-sans-semibold text-xs"
                >
                  Save Card
                </Text>
              </TactilePressable>
            </View>
          </TactileCard>
        </Animated.View>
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
            <TactilePressable
              onPress={() => setAddOpen(true)}
              scaleTo={0.98}
              style={accentKeycapStyle}
              className="mt-6 py-3.5 rounded-xl items-center justify-center"
            >
              <Text
                style={{ color: palette.onAccent }}
                className="font-sans-semibold text-sm"
              >
                Add Flashcard
              </Text>
            </TactilePressable>
          </TactileCard>
        </View>
      ) : finished ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          className="flex-1 px-6 justify-center"
        >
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
              <TactilePressable
                onPress={handleRestart}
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
                  Restart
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
            {/* Physical anodized / ceramic index plate with 3D flip */}
            <Animated.View key={currentCard.id} entering={FadeIn.duration(200)}>
              <Pressable onPress={handleToggleFlip} className="relative">
                {/* Front face (Question) */}
                <Animated.View
                  pointerEvents={flipped ? 'none' : 'auto'}
                  style={[indexPlateSurfaceStyle, frontFaceStyle]}
                  className="min-h-[340px] rounded-3xl p-7 justify-between"
                >
                  <View className="flex-row items-center justify-between">
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans text-xs"
                    >
                      Question
                    </Text>
                    <LedDot color={subject.colorHex} size={5} />
                  </View>

                  <View className="py-6">
                    <Text
                      style={{ color: palette.textPrimary }}
                      className="font-sans-semibold text-[22px] leading-8"
                    >
                      {currentCard.front}
                    </Text>

                    {hintOpen && currentCard.hint ? (
                      <Text
                        style={{ color: palette.textMuted }}
                        className="font-sans text-sm leading-6 mt-5"
                      >
                        {currentCard.hint}
                      </Text>
                    ) : null}
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans text-xs"
                    >
                      Tap to reveal
                    </Text>

                    {currentCard.hint ? (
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
                </Animated.View>

                {/* Back face (Answer) */}
                <Animated.View
                  pointerEvents={flipped ? 'auto' : 'none'}
                  style={[StyleSheet.absoluteFill, indexPlateSurfaceStyle, backFaceStyle]}
                  className="min-h-[340px] rounded-3xl p-7 justify-between"
                >
                  <View className="flex-row items-center justify-between">
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans text-xs"
                    >
                      Answer
                    </Text>
                    <LedDot color={palette.accent} size={5} />
                  </View>

                  <View className="py-6">
                    <Text
                      style={{ color: palette.textPrimary }}
                      className="font-sans text-[18px] leading-7"
                    >
                      {currentCard.back}
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans text-xs"
                    >
                      Tap to flip back
                    </Text>
                  </View>
                </Animated.View>
              </Pressable>
            </Animated.View>
          </ScrollView>

          {/* 4 tactile SM-2 keycaps */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="px-6 pt-2 flex-row gap-2.5"
          >
            {sm2Ratings.map((rating) => (
              <TactilePressable
                key={rating.key}
                onPress={() => handleRate(rating.key)}
                scaleTo={0.96}
                style={{
                  backgroundColor: palette.surface,
                  borderWidth: 1,
                  borderColor: palette.border,
                  borderTopColor: palette.specular,
                  borderBottomWidth: 2,
                  ...(isDark
                    ? {}
                    : {
                        shadowColor: '#141619',
                        shadowOpacity: 0.07,
                        shadowRadius: 5,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 2,
                      }),
                }}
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
              </TactilePressable>
            ))}
          </View>
        </View>
      ) : null}
    </ChassisBackground>
  );
}
