import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Plus } from 'lucide-react-native';
import { Rule } from '@/components/ui/Rule';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import {
  MOCK_FLASHCARD_DECKS,
  MOCK_PDFS,
  MOCK_QUIZZES,
  type PdfDocUi,
} from '@/data/mockUi';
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

function matchesVaultFilter(doc: PdfDocUi, filter: VaultFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Formula') return doc.tag === 'Formula Sheet';
  return doc.tag === filter;
}

function getScoreColor(scorePct: number | null): string {
  if (scorePct === null) return colors.textDim;
  if (scorePct >= 85) return colors.onTrack;
  if (scorePct >= 70) return colors.textPrimary;
  return colors.atRisk;
}

export default function ReviewScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ReviewTab>('vault');
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>('All');
  const [importNotice, setImportNotice] = useState(false);

  const filteredPdfs = useMemo(
    () => MOCK_PDFS.filter((doc) => matchesVaultFilter(doc, vaultFilter)),
    [vaultFilter]
  );

  const totalDueCards = useMemo(
    () => MOCK_FLASHCARD_DECKS.reduce((sum, deck) => sum + deck.dueCount, 0),
    []
  );

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      <ScreenHeader
        title="Review"
        right={
          <Pressable
            onPress={() => setImportNotice((prev) => !prev)}
            className="flex-row items-center gap-1.5 px-2.5 py-1.5 border border-border active:bg-surface"
          >
            <Plus size={13} strokeWidth={2.25} color={colors.accent} />
            <Text className="font-mono-medium text-xs tracking-wider uppercase text-text-primary">
              Import
            </Text>
          </Pressable>
        }
      />

      {importNotice ? (
        <View className="flex-row items-center justify-between px-5 py-2.5 bg-surface border-b border-border">
          <Text className="font-mono text-[11px] text-text-muted">
            LOCAL PDF IMPORT · OFFLINE VAULT READY
          </Text>
          <Pressable onPress={() => setImportNotice(false)} hitSlop={8}>
            <Text className="font-mono-medium text-[11px] uppercase text-accent">
              Dismiss
            </Text>
          </Pressable>
        </View>
      ) : null}

      <SegmentSwitch options={REVIEW_TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === 'vault' ? (
        <View className="flex-1">
          {/* Horizontal underline filter strip */}
          <View className="border-b border-hairline">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20 }}
            >
              {VAULT_FILTERS.map((filter) => {
                const active = filter === vaultFilter;
                return (
                  <Pressable
                    key={filter}
                    onPress={() => setVaultFilter(filter)}
                    className="mr-6 py-2.5 relative"
                  >
                    <Text
                      className={`font-mono text-[11px] tracking-wider uppercase ${
                        active ? 'text-text-primary' : 'text-text-dim'
                      }`}
                    >
                      {filter}
                    </Text>
                    {active ? (
                      <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
            {filteredPdfs.map((doc) => (
              <View key={doc.id}>
                <Pressable
                  onPress={() => router.push(`/pdf/${doc.id}` as Href)}
                  className="flex-row items-stretch bg-bg active:bg-surface"
                >
                  <View style={{ backgroundColor: doc.colorHex }} className="w-[3px]" />
                  <View className="flex-1 flex-row items-center justify-between px-4 py-4">
                    <View className="flex-1 pr-3">
                      <Text
                        numberOfLines={1}
                        className="font-sans-medium text-[15px] text-text-primary"
                      >
                        {doc.title}
                      </Text>
                      <Text className="font-mono text-[11px] text-text-muted mt-1">
                        {`${doc.subjectCode} · ${doc.pages}p · ${doc.sizeMb} · ${doc.tag}`}
                      </Text>
                    </View>
                    <ChevronRight size={16} strokeWidth={1.75} color={colors.textDim} />
                  </View>
                </Pressable>
                <Rule />
              </View>
            ))}

            {filteredPdfs.length === 0 ? (
              <View className="px-5 py-10">
                <Text className="font-mono text-xs text-text-dim uppercase">
                  0 DOCUMENTS IN {vaultFilter}
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      ) : null}

      {activeTab === 'cards' ? (
        <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="flex-row items-center justify-between px-5 py-2.5 border-b border-hairline">
            <Text className="font-mono text-[11px] text-text-muted uppercase">
              {MOCK_FLASHCARD_DECKS.length} DECKS
            </Text>
            <Text className="font-mono-semibold text-[11px] text-accent uppercase">
              {totalDueCards} DUE TODAY
            </Text>
          </View>

          {MOCK_FLASHCARD_DECKS.map((deck) => (
            <View key={deck.subjectCode}>
              <Pressable
                onPress={() => router.push(`/flashcards/${deck.subjectCode}` as Href)}
                className="flex-row items-stretch bg-bg active:bg-surface"
              >
                <View style={{ backgroundColor: deck.colorHex }} className="w-[3px]" />
                <View className="flex-1 px-4 py-4">
                  <View className="flex-row items-baseline justify-between">
                    <Text className="font-mono-semibold text-xs tracking-wider text-text-primary">
                      {deck.subjectCode}
                    </Text>
                    <Text className="font-mono-semibold text-xs tracking-wider text-accent">
                      {deck.dueCount} DUE
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    className="font-sans-medium text-[15px] text-text-primary mt-1"
                  >
                    {deck.subjectName}
                  </Text>

                  <View className="flex-row items-center justify-between mt-3">
                    <Text className="font-mono text-[11px] text-text-muted">
                      {deck.totalCount} CARDS
                    </Text>
                    <Text className="font-mono text-[11px] text-text-muted">
                      {deck.masteryPct}%
                    </Text>
                  </View>

                  {/* 2px mastery hairline bar */}
                  <View className="h-[2px] w-full bg-hairline mt-1.5 overflow-hidden">
                    <View
                      style={{
                        width: `${deck.masteryPct}%`,
                        backgroundColor: deck.colorHex,
                      }}
                      className="h-full"
                    />
                  </View>
                </View>
              </Pressable>
              <Rule />
            </View>
          ))}
        </ScrollView>
      ) : null}

      {activeTab === 'quizzes' ? (
        <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="flex-row items-center justify-between px-5 py-2.5 border-b border-hairline">
            <Text className="font-mono text-[11px] text-text-muted uppercase">
              {MOCK_QUIZZES.length} QUIZZES
            </Text>
            <Text className="font-mono text-[11px] text-text-dim uppercase">
              LOCAL RUNNER
            </Text>
          </View>

          {MOCK_QUIZZES.map((quiz) => (
            <View key={quiz.id}>
              <Pressable
                onPress={() => router.push(`/quiz/${quiz.id}` as Href)}
                className="flex-row items-stretch bg-bg active:bg-surface"
              >
                <View style={{ backgroundColor: quiz.colorHex }} className="w-[3px]" />
                <View className="flex-1 flex-row items-center justify-between px-4 py-4">
                  <View className="flex-1 pr-4">
                    <Text className="font-mono-semibold text-[11px] tracking-wider text-text-muted">
                      {quiz.subjectCode}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-sans-medium text-[15px] text-text-primary mt-0.5"
                    >
                      {quiz.title}
                    </Text>
                    <Text className="font-mono text-[11px] text-text-dim mt-1">
                      {`${quiz.questionCount} Q · ${quiz.attempts} ${
                        quiz.attempts === 1 ? 'run' : 'runs'
                      } · ${quiz.lastTaken}`}
                    </Text>
                  </View>

                  <View className="items-end">
                    <Text
                      style={{ color: getScoreColor(quiz.lastScorePct) }}
                      className="font-mono-semibold text-lg"
                    >
                      {quiz.lastScorePct !== null ? `${quiz.lastScorePct}%` : '—'}
                    </Text>
                    <ChevronRight size={14} strokeWidth={1.75} color={colors.textDim} />
                  </View>
                </View>
              </Pressable>
              <Rule />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}
