import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  Upload,
} from 'lucide-react-native';
import { useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

type DataActionKey = 'export' | 'restore' | 'import_csv';

const LEAD_TIME_OPTIONS = [
  { key: '7d', minutes: 10080 },
  { key: '3d', minutes: 4320 },
  { key: '1d', minutes: 1440 },
  { key: '2h', minutes: 120 },
] as const;

const DATA_ROWS: {
  key: DataActionKey;
  label: string;
  Icon: typeof Download;
}[] = [
  { key: 'export', label: 'Export JSON', Icon: Download },
  { key: 'restore', label: 'Restore JSON', Icon: Upload },
  { key: 'import_csv', label: 'Import CSV', Icon: FileSpreadsheet },
];

export default function SettingsScreen() {
  const router = useRouter();

  const subjects = useAcademicStore((s) => s.subjects);
  const settings = useAcademicStore((s) => s.settings);
  const updateTargetGwa = useAcademicStore((s) => s.updateTargetGwa);
  const toggleReminderOffset = useAcademicStore((s) => s.toggleReminderOffset);
  const exportBackup = useAcademicStore((s) => s.exportBackup);
  const restoreBackup = useAcademicStore((s) => s.restoreBackup);
  const importBaselineCsv = useAcademicStore((s) => s.importBaselineCsv);

  const [actionStatus, setActionStatus] = useState<{
    key: DataActionKey;
    message: string;
  } | null>(null);

  const unitTotals = useMemo(() => {
    let gwaUnits = 0;
    let nstpUnits = 0;
    for (const s of subjects) {
      if (s.isGwaCounted) gwaUnits += s.totalUnits;
      else nstpUnits += s.totalUnits;
    }
    return { gwaUnits, nstpUnits };
  }, [subjects]);

  const handleDataAction = async (key: DataActionKey) => {
    try {
      if (key === 'export') {
        await exportBackup();
        setActionStatus({ key, message: 'Exported' });
        return;
      }
      if (key === 'restore') {
        const res = await restoreBackup();
        if (!res) return;
        setActionStatus({
          key,
          message: res.ok ? 'Restored' : (res.error ?? 'Failed'),
        });
        return;
      }
      const csv = await importBaselineCsv();
      if (!csv) return;
      setActionStatus({
        key,
        message:
          csv.imported > 0 ? `Imported ${csv.imported}` : (csv.errors[0] ?? 'No matches'),
      });
    } catch {
      setActionStatus({ key, message: 'Action failed' });
    }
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
              <View className="flex-row items-center justify-between py-3.5">
                <Text className="font-sans-medium text-[15px] text-text-primary">
                  Cumulative GWA
                </Text>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() => updateTargetGwa(settings.targetCumGwa - 0.05)}
                    accessibilityLabel="Decrease target GWA"
                    className="w-8 h-8 rounded-lg bg-[#1B212C] items-center justify-center active:bg-white/10"
                  >
                    <Minus size={13} strokeWidth={2} color={colors.textPrimary} />
                  </Pressable>
                  <Text className="w-11 text-center font-mono-semibold text-[15px] text-accent">
                    {settings.targetCumGwa.toFixed(2)}
                  </Text>
                  <Pressable
                    onPress={() => updateTargetGwa(settings.targetCumGwa + 0.05)}
                    accessibilityLabel="Increase target GWA"
                    className="w-8 h-8 rounded-lg bg-[#1B212C] items-center justify-center active:bg-white/10"
                  >
                    <Plus size={13} strokeWidth={2} color={colors.textPrimary} />
                  </Pressable>
                </View>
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
              {LEAD_TIME_OPTIONS.map((opt) => {
                const active = settings.reminderOffsetsMinutes.includes(opt.minutes);
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => void toggleReminderOffset(opt.minutes)}
                    accessibilityLabel={`Toggle ${opt.key} reminder`}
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
                      {opt.key}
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
                const isSelected = actionStatus?.key === row.key;
                const isLast = idx === DATA_ROWS.length - 1;

                return (
                  <View key={row.key}>
                    <Pressable
                      onPress={() => void handleDataAction(row.key)}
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

                      {isSelected && actionStatus ? (
                        <Text className="font-sans-medium text-xs text-accent">
                          {actionStatus.message}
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
            {`BS CpE 2018–2019 · ${unitTotals.gwaUnits.toFixed(0)}u GWA · ${unitTotals.nstpUnits.toFixed(0)}u NSTP · v1.0.0`}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
