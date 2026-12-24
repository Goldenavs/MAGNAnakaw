import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronLeft, ChevronRight, Tag } from 'lucide-react-native';
import { Rule } from '@/components/ui/Rule';
import { MOCK_PDFS, type PdfDocUi } from '@/data/mockUi';
import { colors } from '@/theme/tokens';

const DOC_TAGS: readonly PdfDocUi['tag'][] = [
  'Midterms',
  'Finals',
  'High-Yield',
  'Formula Sheet',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function PdfViewerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const doc = useMemo(
    () => MOCK_PDFS.find((item) => item.id === id) ?? MOCK_PDFS[0],
    [id]
  );

  const [page, setPage] = useState(1);
  const [tag, setTag] = useState<PdfDocUi['tag']>(doc.tag);
  const [trackWidth, setTrackWidth] = useState(0);

  const totalPages = doc.pages;
  const progressPct = totalPages > 1 ? ((page - 1) / (totalPages - 1)) * 100 : 100;

  const cycleTag = () => {
    const idx = DOC_TAGS.indexOf(tag);
    setTag(DOC_TAGS[(idx + 1) % DOC_TAGS.length]);
  };

  const handlePrev = () => setPage((p) => Math.max(1, p - 1));
  const handleNext = () => setPage((p) => Math.min(totalPages, p + 1));

  const handleTrackPress = (locationX: number) => {
    if (trackWidth <= 0 || totalPages <= 1) return;
    const ratio = Math.min(1, Math.max(0, locationX / trackWidth));
    const targetPage = Math.round(ratio * (totalPages - 1)) + 1;
    setPage(targetPage);
  };

  // Deterministic line widths per page so scrubbing feels responsive
  const lineWidths = useMemo(() => {
    const seed = page * 17;
    return [
      `${78 + (seed % 18)}%`,
      `${62 + ((seed * 3) % 30)}%`,
      `${84 + ((seed * 5) % 12)}%`,
      `${50 + ((seed * 7) % 35)}%`,
      `${72 + ((seed * 11) % 22)}%`,
    ] as const;
  }, [page]);

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      {/* Top reader chrome */}
      <View className="flex-row items-center px-4 py-3 gap-3">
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
            {doc.title}
          </Text>
          <Text className="font-mono text-[10px] text-text-muted mt-0.5 uppercase">
            {`${doc.subjectCode} · ${doc.sizeMb} · OFFLINE`}
          </Text>
        </View>

        <Pressable
          onPress={cycleTag}
          className="flex-row items-center gap-1.5 px-2.5 py-1.5 border border-border active:bg-surface"
        >
          <Tag size={12} strokeWidth={1.75} color={colors.accent} />
          <Text className="font-mono text-[10px] uppercase text-text-primary">
            {tag === 'Formula Sheet' ? 'Formula' : tag}
          </Text>
        </Pressable>

        <View className="pl-1 items-end">
          <Text className="font-mono-semibold text-xs text-text-primary">
            {`${page} / ${totalPages}`}
          </Text>
        </View>
      </View>

      <Rule strong />

      {/* Dark paper preview canvas */}
      <View className="flex-1 px-5 py-5 justify-center">
        <View className="flex-1 bg-surface border border-border overflow-hidden relative">
          {/* 3px top subject accent rail */}
          <View style={{ backgroundColor: doc.colorHex }} className="h-[3px] w-full" />

          {/* Large subtle page watermark */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
          >
            <Text className="font-mono-bold text-[112px] text-hairline tracking-tighter">
              {pad2(page)}
            </Text>
          </View>

          {/* Document sheet header telemetry */}
          <View className="flex-row items-center justify-between px-5 pt-4 pb-3 border-b border-hairline">
            <Text className="font-mono text-[10px] tracking-wider uppercase text-text-dim">
              {`SHEET ${pad2(page)} OF ${pad2(totalPages)}`}
            </Text>
            <Text className="font-mono text-[10px] tracking-wider uppercase text-text-dim">
              {doc.addedAt}
            </Text>
          </View>

          {/* Clean schematic placeholder content */}
          <View className="flex-1 px-6 py-6 justify-between">
            <View>
              {/* Section title placeholder */}
              <View className="flex-row items-center gap-2 mb-4">
                <View style={{ backgroundColor: doc.colorHex }} className="w-2 h-2" />
                <View className="h-2.5 w-44 bg-border" />
              </View>

              {/* Paragraph schematic lines */}
              <View className="gap-2.5">
                {lineWidths.slice(0, 3).map((w, idx) => (
                  <View
                    key={`p1-${idx}`}
                    style={{ width: w }}
                    className="h-[3px] bg-hairline"
                  />
                ))}
              </View>
            </View>

            {/* Formula / schematic block */}
            <View className="border border-border bg-bg/70 p-4">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="font-mono text-[10px] uppercase text-text-muted">
                  {`FIG ${page}.1 · ${doc.subjectCode}`}
                </Text>
                <Text className="font-mono text-[10px] uppercase text-text-dim">
                  {tag}
                </Text>
              </View>
              <View className="h-[1px] bg-hairline mb-3" />
              <View className="gap-2">
                <View className="h-[4px] w-3/4 bg-border" />
                <View className="h-[4px] w-1/2 bg-hairline" />
              </View>
            </View>

            {/* Lower paragraph schematic lines */}
            <View className="gap-2.5">
              {lineWidths.slice(2).map((w, idx) => (
                <View
                  key={`p2-${idx}`}
                  style={{ width: w }}
                  className="h-[3px] bg-hairline"
                />
              ))}
            </View>
          </View>

          {/* Sheet footer */}
          <View className="flex-row items-center justify-between px-5 py-2.5 border-t border-hairline">
            <Text className="font-mono text-[10px] text-text-dim uppercase">
              OLED PAPER · 100%
            </Text>
            <Text className="font-mono text-[10px] text-text-dim">
              {`${pad2(page)} / ${pad2(totalPages)}`}
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom thumb-zone page scrubber */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        className="border-t border-border bg-bg px-4 pt-3"
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={handlePrev}
            disabled={page <= 1}
            className={`flex-row items-center gap-1 px-3 py-2.5 border border-border active:bg-surface ${
              page <= 1 ? 'opacity-35' : ''
            }`}
          >
            <ChevronLeft size={15} strokeWidth={1.75} color={colors.textPrimary} />
            <Text className="font-mono-medium text-xs uppercase text-text-primary">
              Prev
            </Text>
          </Pressable>

          {/* Hairline scrub track */}
          <Pressable
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            onPress={(e) => handleTrackPress(e.nativeEvent.locationX)}
            className="flex-1 py-4 justify-center"
            accessibilityLabel="Page Scrubber"
          >
            <View className="h-[2px] w-full bg-border relative">
              <View style={{ width: `${progressPct}%` }} className="h-full bg-accent" />
              <View
                style={{ left: `${progressPct}%`, marginLeft: -4 }}
                className="absolute -top-[5px] w-2 h-3 bg-text-primary"
              />
            </View>
          </Pressable>

          <Pressable
            onPress={handleNext}
            disabled={page >= totalPages}
            className={`flex-row items-center gap-1 px-3 py-2.5 border border-border active:bg-surface ${
              page >= totalPages ? 'opacity-35' : ''
            }`}
          >
            <Text className="font-mono-medium text-xs uppercase text-text-primary">
              Next
            </Text>
            <ChevronRight size={15} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
