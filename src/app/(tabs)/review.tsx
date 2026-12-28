import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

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

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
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
            <Plus size={15} strokeWidth={2} color={colors.accent} />
            <Text className="font-sans-medium text-sm text-accent">
              {activeTab === 'quizzes' ? 'New' : 'Import'}
            </Text>
          </Pressable>
        }
      />

      {importOpen ? (
        <View className="mx-6 mb-4 p-4 rounded-2xl bg-[#13171E] gap-3.5">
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
                    className={`text-xs ${
                      active
                        ? 'font-sans-semibold text-accent'
                        : 'font-sans-medium text-text-muted'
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
                <Pressable key={tag} onPress={() => setImportTag(tag)} className="py-1">
                  <Text
                    className={`text-xs ${
                      active
                        ? 'font-sans-semibold text-text-primary'
                        : 'font-sans text-text-dim'
                    }`}
                  >
                    {tag === 'Formula Sheet' ? 'Formula' : tag}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View className="flex-row items-center justify-end gap-4 pt-1">
            <Pressable onPress={() => setImportOpen(false)} hitSlop={8}>
              <Text className="font-sans text-xs text-text-dim">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleImportPdf()}
              className="px-4 py-2 rounded-xl bg-accent active:opacity-85"
            >
              <Text className="font-sans-semibold text-xs text-bg">Choose PDF</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {quizFormOpen ? (
        <View className="mx-6 mb-4 p-4 rounded-2xl bg-[#13171E] gap-3">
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
                    className={`text-xs ${
                      active
                        ? 'font-sans-semibold text-accent'
                        : 'font-sans-medium text-text-muted'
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
            placeholderTextColor={colors.textDim}
            className="bg-[#1B212C] rounded-xl px-3.5 py-2.5 font-sans text-sm text-text-primary"
          />
          <TextInput
            value={quizQuestion}
            onChangeText={setQuizQuestion}
            placeholder="First question (optional)"
            placeholderTextColor={colors.textDim}
            className="bg-[#1B212C] rounded-xl px-3.5 py-2.5 font-sans text-sm text-text-primary"
          />
          <View className="flex-row gap-2">
            <TextInput
              value={quizOptionA}
              onChangeText={setQuizOptionA}
              placeholder="Correct answer"
              placeholderTextColor={colors.textDim}
              className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-sans text-xs text-text-primary"
            />
            <TextInput
              value={quizOptionB}
              onChangeText={setQuizOptionB}
              placeholder="Distractor"
              placeholderTextColor={colors.textDim}
              className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-sans text-xs text-text-primary"
            />
          </View>

          <View className="flex-row items-center justify-end gap-4 pt-1">
            <Pressable onPress={() => setQuizFormOpen(false)} hitSlop={8}>
              <Text className="font-sans text-xs text-text-dim">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleCreateQuiz}
              className="px-4 py-2 rounded-xl bg-accent active:opacity-85"
            >
              <Text className="font-sans-semibold text-xs text-bg">Create Quiz</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {importNotice ? (
        <View className="mx-6 mb-4 px-4 py-3 rounded-2xl bg-[#13171E] flex-row items-center justify-between">
          <Text className="font-sans text-xs text-text-muted flex-1 pr-3">
            {importNotice}
          </Text>
          <Pressable onPress={() => setImportNotice(null)} hitSlop={8}>
            <Text className="font-sans-medium text-xs text-text-dim">Dismiss</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="px-6 mb-5">
        <SegmentSwitch options={REVIEW_TABS} value={activeTab} onChange={setActiveTab} />
      </View>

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
                    className={`text-sm ${
                      active
                        ? 'font-sans-semibold text-text-primary'
                        : 'font-sans text-text-dim'
                    }`}
                  >
                    {filter}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View className="rounded-2xl bg-[#13171E] overflow-hidden">
            {filteredPdfs.map((doc, idx) => {
              const subj = subjectById.get(doc.subjectId);
              return (
                <Pressable
                  key={doc.id}
                  onPress={() => router.push(`/pdf/${doc.id}` as Href)}
                  className={`px-5 py-4 flex-row items-center gap-3.5 active:bg-[#1B212C] ${
                    idx > 0 ? 'border-t border-white/[0.04]' : ''
                  }`}
                >
                  <View
                    style={{ backgroundColor: subj?.colorHex ?? colors.accent }}
                    className="w-1.5 h-1.5 rounded-full"
                  />
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className="font-sans-medium text-[15px] text-text-primary"
                    >
                      {cleanPdfTitle(doc.title)}
                    </Text>
                    <Text className="font-sans text-[13px] text-text-muted mt-0.5">
                      {subj?.code ?? 'Course'} · {doc.tag}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {filteredPdfs.length === 0 ? (
              <View className="px-5 py-8">
                <Text className="font-sans text-sm text-text-dim">
                  {vaultFilter === 'All'
                    ? 'No PDFs imported yet'
                    : `No documents in ${vaultFilter}`}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      ) : null}

      {activeTab === 'cards' ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 36 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="rounded-2xl bg-[#13171E] overflow-hidden">
            {flashcardDecks.map((deck, idx) => (
              <Pressable
                key={deck.subjectCode}
                onPress={() => router.push(`/flashcards/${deck.subjectCode}` as Href)}
                className={`px-5 py-5 active:bg-[#1B212C] ${
                  idx > 0 ? 'border-t border-white/[0.04]' : ''
                }`}
              >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-row items-center gap-3 flex-1">
                    <View
                      style={{ backgroundColor: deck.colorHex }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                    <Text
                      numberOfLines={1}
                      className="font-sans-medium text-[15px] text-text-primary flex-1"
                    >
                      {deck.subjectName}
                    </Text>
                  </View>

                  <Text className="font-mono-medium text-[13px] text-accent">
                    {deck.dueCount}{' '}
                    <Text className="font-sans text-xs text-accent">due</Text>
                  </Text>
                </View>

                <View className="h-1 w-full rounded-full bg-[#1B212C] mt-3.5 overflow-hidden">
                  <View
                    style={{
                      width: `${deck.masteryPct}%`,
                      backgroundColor: deck.colorHex,
                    }}
                    className="h-full rounded-full opacity-85"
                  />
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : null}

      {activeTab === 'quizzes' ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 36 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="rounded-2xl bg-[#13171E] overflow-hidden">
            {quizzes.length === 0 ? (
              <View className="px-5 py-8">
                <Text className="font-sans text-sm text-text-dim">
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
                    className={`px-5 py-4 flex-row items-center justify-between gap-4 active:bg-[#1B212C] ${
                      idx > 0 ? 'border-t border-white/[0.04]' : ''
                    }`}
                  >
                    <View className="flex-row items-center gap-3.5 flex-1">
                      <View
                        style={{ backgroundColor: subj?.colorHex ?? colors.accent }}
                        className="w-1.5 h-1.5 rounded-full"
                      />
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="font-sans-medium text-[15px] text-text-primary"
                        >
                          {quiz.title}
                        </Text>
                        <Text className="font-sans text-[13px] text-text-muted mt-0.5">
                          {subj?.code ?? 'Course'}
                        </Text>
                      </View>
                    </View>

                    <Text className="font-mono-medium text-[15px] text-text-primary">
                      {quiz.lastScore !== null ? `${Math.round(quiz.lastScore)}%` : '—'}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}
