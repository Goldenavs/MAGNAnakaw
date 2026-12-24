import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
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

function cleanPdfTitle(filename: string): string {
  return filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');
}

export default function ReviewScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ReviewTab>('vault');
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>('All');
  const [importOpen, setImportOpen] = useState(false);

  const filteredPdfs = useMemo(
    () => MOCK_PDFS.filter((doc) => matchesVaultFilter(doc, vaultFilter)),
    [vaultFilter]
  );

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      <ScreenHeader
        title="Review"
        right={
          <Pressable
            onPress={() => setImportOpen((prev) => !prev)}
            hitSlop={10}
            className="flex-row items-center gap-1 py-1 active:opacity-70"
          >
            <Plus size={15} strokeWidth={2} color={colors.accent} />
            <Text className="font-sans-medium text-sm text-accent">Import</Text>
          </Pressable>
        }
      />

      {importOpen ? (
        <View className="mx-6 mb-4 px-4 py-3.5 rounded-2xl bg-[#13171E] flex-row items-center justify-between">
          <Text className="font-sans text-sm text-text-muted">
            Offline PDF vault ready for local files
          </Text>
          <Pressable onPress={() => setImportOpen(false)} hitSlop={8}>
            <Text className="font-sans-medium text-sm text-text-primary">Close</Text>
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
            {filteredPdfs.map((doc, idx) => (
              <Pressable
                key={doc.id}
                onPress={() => router.push(`/pdf/${doc.id}` as Href)}
                className={`px-5 py-4 flex-row items-center gap-3.5 active:bg-[#1B212C] ${
                  idx > 0 ? 'border-t border-white/[0.04]' : ''
                }`}
              >
                <View
                  style={{ backgroundColor: doc.colorHex }}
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
                    {doc.subjectCode} ·{' '}
                    <Text className="font-mono text-xs text-text-muted">
                      {doc.pages}p
                    </Text>
                  </Text>
                </View>
              </Pressable>
            ))}

            {filteredPdfs.length === 0 ? (
              <View className="px-5 py-8">
                <Text className="font-sans text-sm text-text-dim">
                  No documents in {vaultFilter}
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
            {MOCK_FLASHCARD_DECKS.map((deck, idx) => (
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
            {MOCK_QUIZZES.map((quiz, idx) => (
              <Pressable
                key={quiz.id}
                onPress={() => router.push(`/quiz/${quiz.id}` as Href)}
                className={`px-5 py-4 flex-row items-center justify-between gap-4 active:bg-[#1B212C] ${
                  idx > 0 ? 'border-t border-white/[0.04]' : ''
                }`}
              >
                <View className="flex-row items-center gap-3.5 flex-1">
                  <View
                    style={{ backgroundColor: quiz.colorHex }}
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
                      {quiz.subjectCode}
                    </Text>
                  </View>
                </View>

                <Text className="font-mono-medium text-[15px] text-text-primary">
                  {quiz.lastScorePct !== null ? `${quiz.lastScorePct}%` : '—'}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}
