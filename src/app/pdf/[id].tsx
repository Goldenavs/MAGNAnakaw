import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

const DOC_TAGS = ['Midterms', 'Finals', 'High-Yield', 'Formula Sheet'] as const;

function cleanPdfTitle(filename: string): string {
  return filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');
}

export default function PdfViewerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const pdfDocuments = useAcademicStore((s) => s.pdfDocuments);
  const subjects = useAcademicStore((s) => s.subjects);
  const updatePdfTag = useAcademicStore((s) => s.updatePdfTag);
  const deletePdf = useAcademicStore((s) => s.deletePdf);

  const numericId = Number(id);
  const doc = useMemo(
    () => pdfDocuments.find((item) => item.id === numericId) ?? null,
    [pdfDocuments, numericId]
  );

  const subject = useMemo(
    () => (doc ? (subjects.find((s) => s.id === doc.subjectId) ?? null) : null),
    [doc, subjects]
  );

  const [page, setPage] = useState(1);
  const totalPages = 1;

  const lineWidths = useMemo(() => {
    const seed = page * 13;
    return [
      `${74 + (seed % 20)}%`,
      `${58 + ((seed * 3) % 32)}%`,
      `${82 + ((seed * 5) % 14)}%`,
      `${48 + ((seed * 7) % 36)}%`,
      `${68 + ((seed * 11) % 24)}%`,
    ] as const;
  }, [page]);

  if (!doc) {
    return (
      <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg px-6 pt-6">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          className="w-9 h-9 rounded-xl bg-[#13171E] items-center justify-center mb-6"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-sans text-sm text-text-muted">Document not found.</Text>
      </View>
    );
  }

  const cycleTag = () => {
    const idx = DOC_TAGS.indexOf(doc.tag as (typeof DOC_TAGS)[number]);
    const next = DOC_TAGS[(idx + 1) % DOC_TAGS.length];
    updatePdfTag(doc.id, next);
  };

  const handleDelete = async () => {
    await deletePdf(doc.id);
    router.back();
  };

  const handlePrev = () => setPage((p) => Math.max(1, p - 1));
  const handleNext = () => setPage((p) => Math.min(totalPages, p + 1));

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-bg">
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-4 gap-4">
        <View className="flex-row items-center gap-3.5 flex-1">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Back"
            className="w-9 h-9 rounded-xl bg-[#13171E] items-center justify-center active:bg-[#1B212C]"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="font-sans-semibold text-[15px] text-text-primary"
            >
              {cleanPdfTitle(doc.title)}
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <View
                style={{ backgroundColor: subject?.colorHex ?? colors.accent }}
                className="w-1.5 h-1.5 rounded-full"
              />
              <Text className="font-sans text-xs text-text-muted">
                {subject?.code ?? 'Course'}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-3">
          <Pressable onPress={cycleTag} hitSlop={10} className="py-1 active:opacity-70">
            <Text className="font-sans-medium text-xs text-text-muted">
              {doc.tag === 'Formula Sheet' ? 'Formula' : doc.tag}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleDelete()}
            hitSlop={10}
            accessibilityLabel="Delete PDF"
            className="p-1 active:opacity-60"
          >
            <Trash2 size={16} strokeWidth={1.75} color={colors.textDim} />
          </Pressable>
        </View>
      </View>

      {/* Calm dark reading canvas */}
      <View className="flex-1 px-6 py-2 justify-center">
        <View className="flex-1 rounded-2xl bg-[#13171E] p-7 justify-between overflow-hidden relative">
          {/* Quiet page watermark */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
          >
            <Text className="font-mono-semibold text-[96px] text-white/[0.03]">
              {page}
            </Text>
          </View>

          <View>
            <View className="flex-row items-center gap-2.5 mb-6">
              <View
                style={{ backgroundColor: subject?.colorHex ?? colors.accent }}
                className="w-1.5 h-1.5 rounded-full opacity-80"
              />
              <Text numberOfLines={1} className="font-mono text-xs text-text-muted">
                {doc.title}
              </Text>
            </View>

            <View className="gap-3.5">
              {lineWidths.slice(0, 3).map((w, idx) => (
                <View
                  key={`top-${idx}`}
                  style={{ width: w }}
                  className="h-1.5 rounded-full bg-white/[0.05]"
                />
              ))}
            </View>
          </View>

          {/* Soft tonal offline vault info block */}
          <View className="rounded-xl bg-[#1B212C]/60 p-5 gap-2">
            <Text className="font-sans-medium text-xs text-text-primary">
              Stored offline in local vault
            </Text>
            <Text numberOfLines={2} className="font-mono text-[11px] text-text-dim">
              {doc.localUri}
            </Text>
          </View>

          <View className="gap-3.5">
            {lineWidths.slice(2).map((w, idx) => (
              <View
                key={`bot-${idx}`}
                style={{ width: w }}
                className="h-1.5 rounded-full bg-white/[0.05]"
              />
            ))}
          </View>
        </View>
      </View>

      {/* Minimal bottom pager */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-6 pt-5 flex-row items-center justify-center gap-7"
      >
        <Pressable
          onPress={handlePrev}
          disabled={page <= 1}
          hitSlop={12}
          className={`py-2 px-3 rounded-xl active:bg-[#13171E] ${
            page <= 1 ? 'opacity-30' : ''
          }`}
        >
          <Text className="font-sans-medium text-sm text-text-primary">Prev</Text>
        </Pressable>

        <Text className="font-sans text-sm text-text-dim">·</Text>

        <Text className="font-mono-medium text-sm text-text-muted">
          {`${page} / ${totalPages}`}
        </Text>

        <Text className="font-sans text-sm text-text-dim">·</Text>

        <Pressable
          onPress={handleNext}
          disabled={page >= totalPages}
          hitSlop={12}
          className={`py-2 px-3 rounded-xl active:bg-[#13171E] ${
            page >= totalPages ? 'opacity-30' : ''
          }`}
        >
          <Text className="font-sans-medium text-sm text-text-primary">Next</Text>
        </Pressable>
      </View>
    </View>
  );
}
