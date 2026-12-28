import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Plus } from 'lucide-react-native';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

type ReviewTab = 'vault' | 'cards' | 'quizzes';
type VaultFilter = 'All' | 'Midterms' | 'Finals' | 'High-Yield' | 'Formula';

const REVIEW_TABS = [
  { value: 'vault', label: 'Vault' },
  { value: 'cards', label: 'Cards' },
  { value: 'quizzes', label: 'Quizzes' },
] as const;

const VAULT_FILTERS: readonly VaultFilter[] = [
  'All',
  'Midterms',
  'Finals',
  'High-Yield',
  'Formula',
];

const IMPORT_TAGS = ['Midterms', 'Finals', 'High-Yield', 'Formula Sheet'] as const;

const FORM_LAYOUT_TRANSITION = LinearTransition.springify().damping(22).stiffness(240);

function matchesVaultFilter(tag: string, filter: VaultFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Formula') return tag === 'Formula Sheet' || tag === 'Formula';
  return tag === filter;
}

function cleanPdfTitle(filename: string): string {
  return filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');
}

export default function ReviewScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { palette } = useTheme();

  const subjects = useAcademicStore((s) => s.subjects);
  const pdfDocuments = useAcademicStore((s) => s.pdfDocuments);
  const flashcards = useAcademicStore((s) => s.flashcards);
  const quizzes = useAcademicStore((s) => s.quizzes);
  const importPdf = useAcademicStore((s) => s.importPdf);
  const addQuiz = useAcademicStore((s) => s.addQuiz);

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.isActiveTerm),
    [subjects]
  );

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s] as const)),
    [subjects]
  );

  const [activeTab, setActiveTab] = useState<ReviewTab>('vault');
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>('All');
  const [importOpen, setImportOpen] = useState(false);
  const [importSubjectId, setImportSubjectId] = useState<number | null>(null);
  const [importTag, setImportTag] = useState<string>('Midterms');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Quick quiz creator
  const [quizFormOpen, setQuizFormOpen] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptionA, setQuizOptionA] = useState('');
  const [quizOptionB, setQuizOptionB] = useState('');

  const selectedImportSubjectId = importSubjectId ?? activeSubjects[0]?.id ?? null;

  const filteredPdfs = useMemo(
    () => pdfDocuments.filter((doc) => matchesVaultFilter(doc.tag, vaultFilter)),
    [pdfDocuments, vaultFilter]
  );

  const flashcardDecks = useMemo(() => {
    const nowIso = new Date().toISOString();
    return activeSubjects.map((subj) => {
      const subjectCards = flashcards.filter((c) => c.subjectId === subj.id);
      const dueCount = subjectCards.filter((c) => c.nextReviewAt <= nowIso).length;
      const masteredCount = subjectCards.filter(
        (c) => c.intervalDays >= 4 || c.nextReviewAt > nowIso
      ).length;
      const masteryPct =
        subjectCards.length > 0
          ? Math.round((masteredCount / subjectCards.length) * 100)
          : 0;
      return {
        subjectCode: subj.code,
        subjectName: subj.name,
        colorHex: subj.colorHex,
        totalCount: subjectCards.length,
        dueCount,
        masteryPct,
      };
    });
  }, [activeSubjects, flashcards]);

  const handleImportPdf = async () => {
    if (!selectedImportSubjectId) return;
    try {
      const created = await importPdf(selectedImportSubjectId, importTag);
      if (created) {
        setImportNotice(`Saved ${cleanPdfTitle(created.title)}`);
        setImportOpen(false);
      }
    } catch {
      setImportNotice('Unable to import PDF');
    }
  };

  const handleCreateQuiz = () => {
    if (!selectedImportSubjectId || !quizTitle.trim()) return;
    const questions =
      quizQuestion.trim() && quizOptionA.trim() && quizOptionB.trim()
        ? [
            {
              question: quizQuestion.trim(),
              optionsJson: JSON.stringify([quizOptionA.trim(), quizOptionB.trim()]),
              correctAnswer: quizOptionA.trim(),
              explanation: null,
            },
          ]
        : [];
    addQuiz({ subjectId: selectedImportSubjectId, title: quizTitle.trim() }, questions);
    setQuizTitle('');
    setQuizQuestion('');
    setQuizOptionA('');
    setQuizOptionB('');
    setQuizFormOpen(false);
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

  return (
    <ChassisBackground style={{ paddingTop: insets.top }}>
      <ScreenHeader
        title="Review"
        right={
          <Pressable
            onPress={() => {
              if (activeTab === 'quizzes') {
                setQuizFormOpen((prev) => !prev);
                setImportOpen(false);
              } else {
                setImportOpen((prev) => !prev);
                setQuizFormOpen(false);
              }
            }}
            hitSlop={10}
            className="flex-row items-center gap-1 py-1 active:opacity-70"
          >
            <Plus size={15} strokeWidth={2} color={palette.accent} />
            <Text style={{ color: palette.accent }} className="font-sans-medium text-sm">
              {activeTab === 'quizzes' ? 'New' : 'Import'}
            </Text>
          </Pressable>
        }
      />

      <Animated.View layout={FORM_LAYOUT_TRANSITION}>
        {importOpen ? (
          <Animated.View entering={FadeIn.duration(180)} layout={FORM_LAYOUT_TRANSITION}>
            <TactileCard className="mx-6 mb-4 gap-3.5">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14 }}
              >
                {activeSubjects.map((subj) => {
                  const active = subj.id === selectedImportSubjectId;
                  return (
                    <Pressable
                      key={subj.id}
                      onPress={() => setImportSubjectId(subj.id)}
                      className="py-1"
                    >
                      <Text
                        style={{
                          color: active ? palette.accent : palette.textMuted,
                        }}
                        className={`text-xs ${
                          active ? 'font-sans-semibold' : 'font-sans-medium'
                        }`}
                      >
                        {subj.code}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14 }}
              >
                {IMPORT_TAGS.map((tag) => {
                  const active = tag === importTag;
                  return (
                    <Pressable
                      key={tag}
                      onPress={() => setImportTag(tag)}
                      className="py-1"
                    >
                      <Text
                        style={{
                          color: active ? palette.textPrimary : palette.textDim,
                        }}
                        className={`text-xs ${active ? 'font-sans-semibold' : 'font-sans'}`}
                      >
                        {tag === 'Formula Sheet' ? 'Formula' : tag}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View className="flex-row items-center justify-end gap-4 pt-1">
                <Pressable onPress={() => setImportOpen(false)} hitSlop={8}>
                  <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                    Cancel
                  </Text>
                </Pressable>
                <TactilePressable
                  onPress={() => void handleImportPdf()}
                  scaleTo={0.97}
                  style={accentKeycapStyle}
                  className="px-4 py-2 rounded-xl"
                >
                  <Text
                    style={{ color: palette.onAccent }}
                    className="font-sans-semibold text-xs"
                  >
                    Choose PDF
                  </Text>
                </TactilePressable>
              </View>
            </TactileCard>
          </Animated.View>
        ) : null}

        {quizFormOpen ? (
          <Animated.View entering={FadeIn.duration(180)} layout={FORM_LAYOUT_TRANSITION}>
            <TactileCard className="mx-6 mb-4 gap-3">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14 }}
              >
                {activeSubjects.map((subj) => {
                  const active = subj.id === selectedImportSubjectId;
                  return (
                    <Pressable
                      key={subj.id}
                      onPress={() => setImportSubjectId(subj.id)}
                      className="py-1"
                    >
                      <Text
                        style={{
                          color: active ? palette.accent : palette.textMuted,
                        }}
                        className={`text-xs ${
                          active ? 'font-sans-semibold' : 'font-sans-medium'
                        }`}
                      >
                        {subj.code}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <TextInput
                value={quizTitle}
                onChangeText={setQuizTitle}
                placeholder="Quiz title"
                placeholderTextColor={palette.textDim}
                style={inputStyle}
                className="rounded-xl px-3.5 py-2.5 font-sans text-sm"
              />
              <TextInput
                value={quizQuestion}
                onChangeText={setQuizQuestion}
                placeholder="First question (optional)"
                placeholderTextColor={palette.textDim}
                style={inputStyle}
                className="rounded-xl px-3.5 py-2.5 font-sans text-sm"
              />
              <View className="flex-row gap-2">
                <TextInput
                  value={quizOptionA}
                  onChangeText={setQuizOptionA}
                  placeholder="Correct answer"
                  placeholderTextColor={palette.textDim}
                  style={inputStyle}
                  className="flex-1 rounded-xl px-3 py-2 font-sans text-xs"
                />
                <TextInput
                  value={quizOptionB}
                  onChangeText={setQuizOptionB}
                  placeholder="Distractor"
                  placeholderTextColor={palette.textDim}
                  style={inputStyle}
                  className="flex-1 rounded-xl px-3 py-2 font-sans text-xs"
                />
              </View>

              <View className="flex-row items-center justify-end gap-4 pt-1">
                <Pressable onPress={() => setQuizFormOpen(false)} hitSlop={8}>
                  <Text style={{ color: palette.textDim }} className="font-sans text-xs">
                    Cancel
                  </Text>
                </Pressable>
                <TactilePressable
                  onPress={handleCreateQuiz}
                  scaleTo={0.97}
                  style={accentKeycapStyle}
                  className="px-4 py-2 rounded-xl"
                >
                  <Text
                    style={{ color: palette.onAccent }}
                    className="font-sans-semibold text-xs"
                  >
                    Create Quiz
                  </Text>
                </TactilePressable>
              </View>
            </TactileCard>
          </Animated.View>
        ) : null}

        {importNotice ? (
          <Animated.View entering={FadeIn.duration(180)} layout={FORM_LAYOUT_TRANSITION}>
            <TactileCard
              noPadding
              className="mx-6 mb-4 px-4 py-3 flex-row items-center justify-between"
            >
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans text-xs flex-1 pr-3"
              >
                {importNotice}
              </Text>
              <Pressable onPress={() => setImportNotice(null)} hitSlop={8}>
                <Text
                  style={{ color: palette.textDim }}
                  className="font-sans-medium text-xs"
                >
                  Dismiss
                </Text>
              </Pressable>
            </TactileCard>
          </Animated.View>
        ) : null}

        <View className="px-6 mb-5">
          <SegmentSwitch
            options={REVIEW_TABS}
            value={activeTab}
            onChange={setActiveTab}
          />
        </View>
      </Animated.View>

      <Animated.View
        key={activeTab}
        entering={FadeIn.duration(200)}
        layout={FORM_LAYOUT_TRANSITION}
        className="flex-1"
      >
        {activeTab === 'vault' ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 36 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Simple text filter row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-5"
              contentContainerStyle={{ gap: 20 }}
            >
              {VAULT_FILTERS.map((filter) => {
                const active = filter === vaultFilter;
                return (
                  <Pressable
                    key={filter}
                    onPress={() => setVaultFilter(filter)}
                    hitSlop={8}
                    className="py-1"
                  >
                    <Text
                      style={{
                        color: active ? palette.textPrimary : palette.textDim,
                      }}
                      className={`text-sm ${active ? 'font-sans-semibold' : 'font-sans'}`}
                    >
                      {filter}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <TactileCard noPadding className="overflow-hidden">
              {filteredPdfs.map((doc, idx) => {
                const subj = subjectById.get(doc.subjectId);
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => router.push(`/pdf/${doc.id}` as Href)}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? palette.elevated : 'transparent',
                      borderTopWidth: idx > 0 ? 1 : 0,
                      borderTopColor: palette.hairline,
                    })}
                    className="px-5 py-4 flex-row items-center gap-3.5"
                  >
                    <LedDot color={subj?.colorHex ?? palette.accent} size={6} />
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        style={{ color: palette.textPrimary }}
                        className="font-sans-medium text-[15px]"
                      >
                        {cleanPdfTitle(doc.title)}
                      </Text>
                      <Text
                        style={{ color: palette.textMuted }}
                        className="font-sans text-[13px] mt-0.5"
                      >
                        {subj?.code ?? 'Course'} · {doc.tag}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              {filteredPdfs.length === 0 ? (
                <View className="px-5 py-8">
                  <Text style={{ color: palette.textDim }} className="font-sans text-sm">
                    {vaultFilter === 'All'
                      ? 'No PDFs imported yet'
                      : `No documents in ${vaultFilter}`}
                  </Text>
                </View>
              ) : null}
            </TactileCard>
          </ScrollView>
        ) : null}

        {activeTab === 'cards' ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 36 }}
            showsVerticalScrollIndicator={false}
          >
            <TactileCard noPadding className="overflow-hidden">
              {flashcardDecks.map((deck, idx) => (
                <Pressable
                  key={deck.subjectCode}
                  onPress={() => router.push(`/flashcards/${deck.subjectCode}` as Href)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? palette.elevated : 'transparent',
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: palette.hairline,
                  })}
                  className="px-5 py-5"
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3 flex-1">
                      <LedDot color={deck.colorHex} size={6} />
                      <Text
                        numberOfLines={1}
                        style={{ color: palette.textPrimary }}
                        className="font-sans-medium text-[15px] flex-1"
                      >
                        {deck.subjectName}
                      </Text>
                    </View>

                    <Text
                      style={{ color: palette.accent }}
                      className="font-mono-medium text-[13px]"
                    >
                      {deck.dueCount}{' '}
                      <Text
                        style={{ color: palette.accent }}
                        className="font-sans text-xs"
                      >
                        due
                      </Text>
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: palette.well,
                      borderWidth: 1,
                      borderColor: palette.border,
                    }}
                    className="h-1.5 w-full rounded-full mt-3.5 overflow-hidden"
                  >
                    <View
                      style={{
                        width: `${deck.masteryPct}%`,
                        backgroundColor: deck.colorHex,
                      }}
                      className="h-full rounded-full opacity-90"
                    />
                  </View>
                </Pressable>
              ))}
            </TactileCard>
          </ScrollView>
        ) : null}

        {activeTab === 'quizzes' ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 36 }}
            showsVerticalScrollIndicator={false}
          >
            <TactileCard noPadding className="overflow-hidden">
              {quizzes.length === 0 ? (
                <View className="px-5 py-8">
                  <Text style={{ color: palette.textDim }} className="font-sans text-sm">
                    No quizzes created yet · Tap + New to add one
                  </Text>
                </View>
              ) : (
                quizzes.map((quiz, idx) => {
                  const subj = subjectById.get(quiz.subjectId);
                  return (
                    <Pressable
                      key={quiz.id}
                      onPress={() => router.push(`/quiz/${quiz.id}` as Href)}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? palette.elevated : 'transparent',
                        borderTopWidth: idx > 0 ? 1 : 0,
                        borderTopColor: palette.hairline,
                      })}
                      className="px-5 py-4 flex-row items-center justify-between gap-4"
                    >
                      <View className="flex-row items-center gap-3.5 flex-1">
                        <LedDot color={subj?.colorHex ?? palette.accent} size={6} />
                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            style={{ color: palette.textPrimary }}
                            className="font-sans-medium text-[15px]"
                          >
                            {quiz.title}
                          </Text>
                          <Text
                            style={{ color: palette.textMuted }}
                            className="font-sans text-[13px] mt-0.5"
                          >
                            {subj?.code ?? 'Course'}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={{ color: palette.textPrimary }}
                        className="font-mono-medium text-[15px]"
                      >
                        {quiz.lastScore !== null ? `${Math.round(quiz.lastScore)}%` : '—'}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </TactileCard>
          </ScrollView>
        ) : null}
      </Animated.View>
    </ChassisBackground>
  );
}
