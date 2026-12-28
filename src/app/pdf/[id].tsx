import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

const DOC_TAGS = ['Midterms', 'Finals', 'High-Yield', 'Formula Sheet'] as const;

function cleanPdfTitle(filename: string): string {
  return filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');
}

export default function PdfViewerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark, palette } = useTheme();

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

  if (!doc) {
    return (
      <View
        style={{ paddingTop: insets.top, backgroundColor: palette.background }}
        className="flex-1 px-6 pt-6"
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => hardwareKeyStyle(pressed)}
          className="w-9 h-9 rounded-xl items-center justify-center mb-6"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
        </Pressable>
        <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
          Document not found.
        </Text>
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

  const watermarkColor = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(20,22,25,0.05)';
  const skeletonBarColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(20,22,25,0.07)';

  return (
    <View
      style={{ paddingTop: insets.top, backgroundColor: palette.background }}
      className="flex-1"
    >
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-4 gap-4">
        <View className="flex-row items-center gap-3.5 flex-1">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Back"
            style={({ pressed }) => hardwareKeyStyle(pressed)}
            className="w-9 h-9 rounded-xl items-center justify-center"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
          </Pressable>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={{ color: palette.textPrimary }}
              className="font-sans-semibold text-[15px]"
            >
              {cleanPdfTitle(doc.title)}
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <LedDot color={subject?.colorHex ?? palette.accent} size={5} />
              <Text style={{ color: palette.textMuted }} className="font-sans text-xs">
                {subject?.code ?? 'Course'}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-3">
          <Pressable onPress={cycleTag} hitSlop={10} className="py-1 active:opacity-70">
            <Text
              style={{ color: palette.textMuted }}
              className="font-sans-medium text-xs"
            >
              {doc.tag === 'Formula Sheet' ? 'Formula' : doc.tag}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleDelete()}
            hitSlop={10}
            accessibilityLabel="Delete PDF"
            className="p-1 active:opacity-60"
          >
            <Trash2 size={16} strokeWidth={1.75} color={palette.textDim} />
          </Pressable>
        </View>
      </View>

      {/* Calm tactile reading canvas */}
      <View className="flex-1 px-6 py-2 justify-center">
        <TactileCard
          noPadding
          className="flex-1 p-7 justify-between overflow-hidden relative"
        >
          {/* Quiet page watermark */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
          >
            <Text
              style={{ color: watermarkColor }}
              className="font-mono-semibold text-[96px]"
            >
              {page}
            </Text>
          </View>

          <View>
            <View className="flex-row items-center gap-2.5 mb-6">
              <LedDot color={subject?.colorHex ?? palette.accent} size={5} />
              <Text
                numberOfLines={1}
                style={{ color: palette.textMuted }}
                className="font-mono text-xs flex-1"
              >
                {doc.title}
              </Text>
            </View>

            <View className="gap-3.5">
              {lineWidths.slice(0, 3).map((w, idx) => (
                <View
                  key={`top-${idx}`}
                  style={{ width: w, backgroundColor: skeletonBarColor }}
                  className="h-1.5 rounded-full"
                />
              ))}
            </View>
          </View>

          {/* Recessed offline vault info well */}
          <TactileCard recessed noPadding className="rounded-xl p-5 gap-2">
            <Text
              style={{ color: palette.textPrimary }}
              className="font-sans-medium text-xs"
            >
              Stored offline in local vault
            </Text>
            <Text
              numberOfLines={2}
              style={{ color: palette.textDim }}
              className="font-mono text-[11px]"
            >
              {doc.localUri}
            </Text>
          </TactileCard>

          <View className="gap-3.5">
            {lineWidths.slice(2).map((w, idx) => (
              <View
                key={`bot-${idx}`}
                style={{ width: w, backgroundColor: skeletonBarColor }}
                className="h-1.5 rounded-full"
              />
            ))}
          </View>
        </TactileCard>
      </View>

      {/* Tactile bottom pager */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-6 pt-5 flex-row items-center justify-center gap-5"
      >
        <Pressable
          onPress={handlePrev}
          disabled={page <= 1}
          hitSlop={12}
          style={({ pressed }) => [
            hardwareKeyStyle(pressed),
            page <= 1 ? { opacity: 0.35 } : null,
          ]}
          className="py-2 px-4 rounded-xl"
        >
          <Text
            style={{ color: palette.textPrimary }}
            className="font-sans-medium text-sm"
          >
            Prev
          </Text>
        </Pressable>

        <Text style={{ color: palette.textDim }} className="font-sans text-sm">
          ·
        </Text>

        <Text style={{ color: palette.textMuted }} className="font-mono-medium text-sm">
          {`${page} / ${totalPages}`}
        </Text>

        <Text style={{ color: palette.textDim }} className="font-sans text-sm">
          ·
        </Text>

        <Pressable
          onPress={handleNext}
          disabled={page >= totalPages}
          hitSlop={12}
          style={({ pressed }) => [
            hardwareKeyStyle(pressed),
            page >= totalPages ? { opacity: 0.35 } : null,
          ]}
          className="py-2 px-4 rounded-xl"
        >
          <Text
            style={{ color: palette.textPrimary }}
            className="font-sans-medium text-sm"
          >
            Next
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
