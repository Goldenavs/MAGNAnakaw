import { type ComponentType, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ArrowLeft, ExternalLink, Trash2 } from 'lucide-react-native';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

const DOC_TAGS = ['Midterms', 'Finals', 'High-Yield', 'Formula Sheet'] as const;

interface NativePdfProps {
  source: { uri: string; cache?: boolean };
  page?: number;
  trustAllCerts?: boolean;
  onLoadComplete?: (numberOfPages: number) => void;
  onPageChanged?: (page: number, numberOfPages: number) => void;
  onError?: (error: unknown) => void;
  style?: object;
}

function resolveNativePdfComponent(): ComponentType<NativePdfProps> | null {
  if (Constants.executionEnvironment === 'storeClient') {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-pdf') as {
      default?: ComponentType<NativePdfProps>;
    };
    return mod?.default ?? null;
  } catch {
    return null;
  }
}

const NativePdf = resolveNativePdfComponent();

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
  const [totalPages, setTotalPages] = useState(1);
  const [pdfError, setPdfError] = useState(false);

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

  if (!doc) {
    return (
      <ChassisBackground style={{ paddingTop: insets.top }} className="px-6 pt-6">
        <TactilePressable
          onPress={() => router.back()}
          hitSlop={12}
          scaleTo={0.94}
          style={hardwareKeyStyle}
          className="w-9 h-9 rounded-xl items-center justify-center mb-6"
        >
          <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
        </TactilePressable>
        <Text style={{ color: palette.textMuted }} className="font-sans text-sm">
          Document not found.
        </Text>
      </ChassisBackground>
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

  const handleOpenExternal = async () => {
    try {
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(doc.localUri, {
          mimeType: 'application/pdf',
          dialogTitle: cleanPdfTitle(doc.title),
        });
      }
    } catch {
      // Ignore user cancellation
    }
  };

  const handlePrev = () => setPage((p) => Math.max(1, p - 1));
  const handleNext = () => setPage((p) => Math.min(totalPages, p + 1));

  const useNativeRenderer = Boolean(NativePdf && !pdfError);

  return (
    <ChassisBackground style={{ paddingTop: insets.top }}>
      {/* Quiet top bar */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-4 gap-4">
        <View className="flex-row items-center gap-3.5 flex-1">
          <TactilePressable
            onPress={() => router.back()}
            hitSlop={12}
            scaleTo={0.94}
            accessibilityLabel="Back"
            style={hardwareKeyStyle}
            className="w-9 h-9 rounded-xl items-center justify-center"
          >
            <ArrowLeft size={18} strokeWidth={1.75} color={palette.textPrimary} />
          </TactilePressable>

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

      {/* Reading canvas: native react-native-pdf in APK/dev builds, fallback in Expo Go */}
      <View className="flex-1 px-6 py-2 justify-center">
        {useNativeRenderer && NativePdf ? (
          <TactileCard noPadding className="flex-1 overflow-hidden">
            <NativePdf
              source={{ uri: doc.localUri, cache: true }}
              page={page}
              trustAllCerts={false}
              onLoadComplete={(numPages) => {
                if (numPages > 0) setTotalPages(numPages);
              }}
              onPageChanged={(nextPage, numPages) => {
                setPage(nextPage);
                if (numPages > 0) setTotalPages(numPages);
              }}
              onError={() => setPdfError(true)}
              style={[styles.pdf, { backgroundColor: palette.surface }]}
            />
          </TactileCard>
        ) : (
          <Animated.View entering={FadeIn.duration(120)} className="flex-1">
            <TactileCard noPadding className="flex-1 p-7 justify-between overflow-hidden">
              <View className="flex-row items-center gap-2.5">
                <LedDot color={subject?.colorHex ?? palette.accent} size={5} />
                <Text
                  numberOfLines={1}
                  style={{ color: palette.textMuted }}
                  className="font-mono text-xs flex-1"
                >
                  {doc.title}
                </Text>
              </View>

              <TactileCard recessed noPadding className="rounded-xl p-5 gap-3">
                <Text
                  style={{ color: palette.textPrimary }}
                  className="font-sans-semibold text-sm"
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
                <Text style={{ color: palette.textMuted }} className="font-sans text-xs">
                  Inline PDF rendering runs in standalone builds.
                </Text>
              </TactileCard>

              <TactilePressable
                onPress={() => void handleOpenExternal()}
                scaleTo={0.97}
                style={{ backgroundColor: palette.accent }}
                className="py-3.5 px-5 rounded-xl flex-row items-center justify-center gap-2"
              >
                <ExternalLink size={15} strokeWidth={2} color={palette.onAccent} />
                <Text
                  style={{ color: palette.onAccent }}
                  className="font-sans-semibold text-sm"
                >
                  Open in device viewer
                </Text>
              </TactilePressable>
            </TactileCard>
          </Animated.View>
        )}
      </View>

      {/* Tactile bottom pager */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-6 pt-5 flex-row items-center justify-center gap-5"
      >
        <TactilePressable
          onPress={handlePrev}
          disabled={page <= 1}
          hitSlop={12}
          scaleTo={0.96}
          style={[hardwareKeyStyle, page <= 1 ? { opacity: 0.35 } : null]}
          className="py-2 px-4 rounded-xl"
        >
          <Text
            style={{ color: palette.textPrimary }}
            className="font-sans-medium text-sm"
          >
            Prev
          </Text>
        </TactilePressable>

        <Text style={{ color: palette.textDim }} className="font-sans text-sm">
          ·
        </Text>

        <Text style={{ color: palette.textMuted }} className="font-mono-medium text-sm">
          {`${page} / ${totalPages}`}
        </Text>

        <Text style={{ color: palette.textDim }} className="font-sans text-sm">
          ·
        </Text>

        <TactilePressable
          onPress={handleNext}
          disabled={page >= totalPages}
          hitSlop={12}
          scaleTo={0.96}
          style={[hardwareKeyStyle, page >= totalPages ? { opacity: 0.35 } : null]}
          className="py-2 px-4 rounded-xl"
        >
          <Text
            style={{ color: palette.textPrimary }}
            className="font-sans-medium text-sm"
          >
            Next
          </Text>
        </TactilePressable>
      </View>
    </ChassisBackground>
  );
}

const styles = StyleSheet.create({
  pdf: {
    flex: 1,
    width: '100%',
  },
});
