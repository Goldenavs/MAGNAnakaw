import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react-native';
import { colors } from '@/theme/tokens';

type LeadTimeKey = '7d' | '3d' | '1d' | '2h';
type DataActionKey = 'export' | 'restore' | 'import_csv';

const LEAD_TIMES: readonly LeadTimeKey[] = ['7d', '3d', '1d', '2h'] as const;

const DATA_ROWS: {
  key: DataActionKey;
  label: string;
  feedback: string;
  Icon: typeof Download;
}[] = [
  {
    key: 'export',
    label: 'Export JSON',
    feedback: 'Ready',
    Icon: Download,
  },
  {
    key: 'restore',
    label: 'Restore JSON',
    feedback: 'Select file',
    Icon: Upload,
  },
  {
    key: 'import_csv',
    label: 'Import CSV',
    feedback: 'Select file',
    Icon: FileSpreadsheet,
  },
];

export default function SettingsScreen() {
  const router = useRouter();

  const [leadTimes, setLeadTimes] = useState<Record<LeadTimeKey, boolean>>({
    '7d': true,
    '3d': true,
    '1d': true,
    '2h': false,
  });

  const [activeAction, setActiveAction] = useState<DataActionKey | null>(null);

  const toggleLeadTime = (key: LeadTimeKey) => {
    setLeadTimes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      {/* Calm Back Header */}
      <View className="flex-row items-center px-6 pt-5 pb-4 gap-3.5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Back"
          className="p-0.5 active:opacity-60"
        >
          <ArrowLeft size={20} strokeWidth={1.75} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-sans-bold text-2xl text-text-primary tracking-tight">
          Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: 44,
        }}
      >
        <View className="gap-7">
          {/* Target */}
          <View>
            <Text className="font-sans-medium text-[13px] text-text-muted mb-2.5 px-1">
              Target
            </Text>
            <View className="bg-[#13171E] rounded-2xl px-5">
              <View className="flex-row items-center justify-between py-4">
                <Text className="font-sans-medium text-[15px] text-text-primary">
                  Cumulative GWA
                </Text>
                <Text className="font-mono-semibold text-[15px] text-accent">4.60</Text>
              </View>

              <View className="h-[1px] bg-white/[0.04]" />

              <View className="flex-row items-center justify-between py-4">
                <Text className="font-sans-medium text-[15px] text-text-primary">
                  Scale
                </Text>
                <Text className="font-mono-medium text-sm text-text-primary">
                  1.0–5.0
                </Text>
              </View>

              <View className="h-[1px] bg-white/[0.04]" />

              <View className="flex-row items-center justify-between py-4">
                <Text className="font-sans-medium text-[15px] text-text-primary">
                  NSTP
                </Text>
                <Text className="font-sans text-sm text-text-muted">NSTP excluded</Text>
              </View>
            </View>
          </View>

          {/* Reminders */}
          <View>
            <Text className="font-sans-medium text-[13px] text-text-muted mb-2.5 px-1">
              Reminders
            </Text>
            <View className="bg-[#13171E] rounded-2xl p-2 flex-row gap-2">
              {LEAD_TIMES.map((key) => {
                const active = leadTimes[key];
                return (
                  <Pressable
                    key={key}
                    onPress={() => toggleLeadTime(key)}
                    accessibilityLabel={`Toggle ${key} reminder`}
                    className={`flex-1 py-3.5 rounded-xl items-center justify-center ${
                      active ? 'bg-[#1E2532]' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        active
                          ? 'font-mono-semibold text-accent'
                          : 'font-mono-medium text-text-muted'
                      }`}
                    >
                      {key}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Data */}
          <View>
            <Text className="font-sans-medium text-[13px] text-text-muted mb-2.5 px-1">
              Data
            </Text>
            <View className="bg-[#13171E] rounded-2xl px-5">
              {DATA_ROWS.map((row, idx) => {
                const Icon = row.Icon;
                const isSelected = activeAction === row.key;
                const isLast = idx === DATA_ROWS.length - 1;

                return (
                  <View key={row.key}>
                    <Pressable
                      onPress={() => setActiveAction(row.key)}
                      className="flex-row items-center justify-between py-4 active:opacity-70"
                    >
                      <View className="flex-row items-center gap-3.5">
                        <Icon
                          size={17}
                          strokeWidth={1.75}
                          color={isSelected ? colors.accent : colors.textMuted}
                        />
                        <Text className="font-sans-medium text-[15px] text-text-primary">
                          {row.label}
                        </Text>
                      </View>

                      {isSelected ? (
                        <Text className="font-sans-medium text-xs text-accent">
                          {row.feedback}
                        </Text>
                      ) : (
                        <ChevronRight
                          size={16}
                          strokeWidth={1.75}
                          color={colors.textDim}
                        />
                      )}
                    </Pressable>
                    {isLast ? null : <View className="h-[1px] bg-white/[0.04]" />}
                  </View>
                );
              })}
            </View>
          </View>

          {/* Quiet Footer */}
          <Text className="font-sans text-xs text-text-dim text-center pt-2">
            BS CpE 2018–2019 · 187u GWA · 6u NSTP · v1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
