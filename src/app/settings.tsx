import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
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
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { Rule } from '@/components/ui/Rule';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { useAcademicStore } from '@/stores/useAcademicStore';
import type { ThemeMode } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type DataActionKey = 'export' | 'restore' | 'import_csv';

const THEME_OPTIONS: readonly { value: ThemeMode; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
] as const;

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
  const { isDark, palette } = useTheme();

  const subjects = useAcademicStore((s) => s.subjects);
  const settings = useAcademicStore((s) => s.settings);
  const setThemeMode = useAcademicStore((s) => s.setThemeMode);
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
    <ChassisBackground>
      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        {/* Calm Back Header */}
        <View className="flex-row items-center px-6 pt-5 pb-4 gap-3.5">
          <TactilePressable
            onPress={() => router.back()}
            hitSlop={10}
            scaleTo={0.92}
            accessibilityLabel="Back"
            className="p-0.5"
          >
            <ArrowLeft size={20} strokeWidth={1.75} color={palette.textPrimary} />
          </TactilePressable>
          <Text
            style={{ color: palette.textPrimary }}
            className="font-sans-bold text-2xl tracking-tight"
          >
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
            {/* Appearance */}
            <View>
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans-medium text-[13px] mb-2.5 px-1"
              >
                Appearance
              </Text>
              <SegmentSwitch
                options={THEME_OPTIONS}
                value={settings.themeMode}
                onChange={setThemeMode}
              />
            </View>

            {/* Target */}
            <View>
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans-medium text-[13px] mb-2.5 px-1"
              >
                Target
              </Text>
              <TactileCard noPadding className="px-5">
                <View className="flex-row items-center justify-between py-3.5">
                  <Text
                    style={{ color: palette.textPrimary }}
                    className="font-sans-medium text-[15px]"
                  >
                    Cumulative GWA
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <TactilePressable
                      onPress={() => updateTargetGwa(settings.targetCumGwa - 0.05)}
                      scaleTo={0.92}
                      accessibilityLabel="Decrease target GWA"
                      style={{
                        backgroundColor: isDark ? palette.elevated : palette.well,
                        borderWidth: 1,
                        borderColor: palette.border,
                        borderTopColor: isDark ? palette.specular : palette.border,
                      }}
                      className="w-8 h-8 rounded-lg items-center justify-center"
                    >
                      <Minus size={13} strokeWidth={2} color={palette.textPrimary} />
                    </TactilePressable>
                    <Text
                      style={{
                        color: palette.accent,
                        fontVariant: ['tabular-nums'],
                      }}
                      className="w-11 text-center font-mono-semibold text-[15px]"
                    >
                      {settings.targetCumGwa.toFixed(2)}
                    </Text>
                    <TactilePressable
                      onPress={() => updateTargetGwa(settings.targetCumGwa + 0.05)}
                      scaleTo={0.92}
                      accessibilityLabel="Increase target GWA"
                      style={{
                        backgroundColor: isDark ? palette.elevated : palette.well,
                        borderWidth: 1,
                        borderColor: palette.border,
                        borderTopColor: isDark ? palette.specular : palette.border,
                      }}
                      className="w-8 h-8 rounded-lg items-center justify-center"
                    >
                      <Plus size={13} strokeWidth={2} color={palette.textPrimary} />
                    </TactilePressable>
                  </View>
                </View>

                <Rule />

                <View className="flex-row items-center justify-between py-4">
                  <Text
                    style={{ color: palette.textPrimary }}
                    className="font-sans-medium text-[15px]"
                  >
                    Scale
                  </Text>
                  <Text
                    style={{
                      color: palette.textPrimary,
                      fontVariant: ['tabular-nums'],
                    }}
                    className="font-mono-medium text-sm"
                  >
                    1.0–5.0
                  </Text>
                </View>

                <Rule />

                <View className="flex-row items-center justify-between py-4">
                  <Text
                    style={{ color: palette.textPrimary }}
                    className="font-sans-medium text-[15px]"
                  >
                    NSTP
                  </Text>
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-sm"
                  >
                    NSTP excluded
                  </Text>
                </View>
              </TactileCard>
            </View>

            {/* Reminders */}
            <View>
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans-medium text-[13px] mb-2.5 px-1"
              >
                Reminders
              </Text>
              <TactileCard recessed noPadding className="p-1.5 flex-row gap-1.5">
                {LEAD_TIME_OPTIONS.map((opt) => {
                  const active = settings.reminderOffsetsMinutes.includes(opt.minutes);
                  return (
                    <TactilePressable
                      key={opt.key}
                      onPress={() => void toggleReminderOffset(opt.minutes)}
                      scaleTo={0.95}
                      accessibilityLabel={`Toggle ${opt.key} reminder`}
                      style={
                        active
                          ? {
                              backgroundColor: isDark
                                ? palette.elevated
                                : palette.surface,
                              borderWidth: 1,
                              borderColor: palette.border,
                              borderTopColor: palette.specular,
                              ...(isDark
                                ? {}
                                : {
                                    shadowColor: '#141619',
                                    shadowOpacity: 0.07,
                                    shadowRadius: 4,
                                    shadowOffset: { width: 0, height: 1 },
                                    elevation: 1,
                                  }),
                            }
                          : { borderWidth: 1, borderColor: 'transparent' }
                      }
                      className="flex-1 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                    >
                      {active ? <LedDot color={palette.accent} size={4} /> : null}
                      <Text
                        style={{
                          color: active ? palette.accent : palette.textMuted,
                          fontVariant: ['tabular-nums'],
                        }}
                        className={`text-sm ${
                          active ? 'font-mono-semibold' : 'font-mono-medium'
                        }`}
                      >
                        {opt.key}
                      </Text>
                    </TactilePressable>
                  );
                })}
              </TactileCard>
            </View>

            {/* Data */}
            <View>
              <Text
                style={{ color: palette.textMuted }}
                className="font-sans-medium text-[13px] mb-2.5 px-1"
              >
                Data
              </Text>
              <TactileCard noPadding className="px-5">
                {DATA_ROWS.map((row, idx) => {
                  const Icon = row.Icon;
                  const isSelected = actionStatus?.key === row.key;
                  const isLast = idx === DATA_ROWS.length - 1;

                  return (
                    <View key={row.key}>
                      <TactilePressable
                        onPress={() => void handleDataAction(row.key)}
                        scaleTo={0.985}
                        className="flex-row items-center justify-between py-4"
                      >
                        <View className="flex-row items-center gap-3.5">
                          <Icon
                            size={17}
                            strokeWidth={1.75}
                            color={isSelected ? palette.accent : palette.textMuted}
                          />
                          <Text
                            style={{ color: palette.textPrimary }}
                            className="font-sans-medium text-[15px]"
                          >
                            {row.label}
                          </Text>
                        </View>

                        {isSelected && actionStatus ? (
                          <Animated.Text
                            key={`${actionStatus.key}-${actionStatus.message}`}
                            entering={FadeIn.duration(200)}
                            style={{ color: palette.accent }}
                            className="font-sans-medium text-xs"
                          >
                            {actionStatus.message}
                          </Animated.Text>
                        ) : (
                          <ChevronRight
                            size={16}
                            strokeWidth={1.75}
                            color={palette.textDim}
                          />
                        )}
                      </TactilePressable>
                      {isLast ? null : <Rule />}
                    </View>
                  );
                })}
              </TactileCard>
            </View>

            {/* Quiet Footer */}
            <Text
              style={{ color: palette.textDim }}
              className="font-sans text-xs text-center pt-2"
            >
              {`BS CpE 2018–2019 · ${unitTotals.gwaUnits.toFixed(0)}u GWA · ${unitTotals.nstpUnits.toFixed(0)}u NSTP · v1.0.0`}
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ChassisBackground>
  );
}
