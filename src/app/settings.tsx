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
import { Rule } from '@/components/ui/Rule';
import { colors } from '@/theme/tokens';

type LeadTimeKey = '7d' | '3d' | '1d' | '2h';
type BackupActionKey = 'export' | 'restore' | 'import_csv';

const LEAD_TIMES: readonly LeadTimeKey[] = ['7d', '3d', '1d', '2h'] as const;

const BACKUP_ROWS: {
  key: BackupActionKey;
  label: string;
  defaultHint: string;
  tappedHint: string;
  Icon: typeof Download;
}[] = [
  {
    key: 'export',
    label: 'Export JSON Backup',
    defaultHint: 'Offline · Local SQLite',
    tappedHint: 'Snapshot ready · Local SQLite',
    Icon: Download,
  },
  {
    key: 'restore',
    label: 'Restore JSON Backup',
    defaultHint: 'Offline · Local SQLite',
    tappedHint: 'Awaiting .json · Local SQLite',
    Icon: Upload,
  },
  {
    key: 'import_csv',
    label: 'Import Prior Grades CSV',
    defaultHint: 'Offline · Local SQLite',
    tappedHint: 'Awaiting .csv · Local SQLite',
    Icon: FileSpreadsheet,
  },
];

function SectionBand({ label, right }: { label: string; right?: string }) {
  return (
    <View className="bg-surface border-b border-hairline px-5 py-2 flex-row items-center justify-between">
      <Text className="font-mono-semibold text-[10px] tracking-widest uppercase text-text-muted">
        {label}
      </Text>
      {right ? (
        <Text className="font-mono text-[10px] tracking-wider text-text-dim">
          {right}
        </Text>
      ) : null}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();

  const [leadTimes, setLeadTimes] = useState<Record<LeadTimeKey, boolean>>({
    '7d': true,
    '3d': true,
    '1d': true,
    '2h': false,
  });

  const [lastBackupAction, setLastBackupAction] = useState<BackupActionKey | null>(null);

  const toggleLeadTime = (key: LeadTimeKey) => {
    setLeadTimes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeLeadSummary =
    LEAD_TIMES.filter((k) => leadTimes[k]).join(' · ') || 'Disabled';

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      {/* Back Header */}
      <View>
        <View className="flex-row items-center px-5 pt-4 pb-3 gap-3">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityLabel="Back"
            className="p-0.5 active:opacity-60"
          >
            <ArrowLeft size={20} strokeWidth={1.75} color={colors.textPrimary} />
          </Pressable>
          <Text className="font-display text-2xl text-text-primary tracking-tight">
            Settings
          </Text>
        </View>
        <Rule strong />
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        {/* TARGET */}
        <SectionBand label="Target" />

        <View className="flex-row items-center justify-between px-5 py-3.5">
          <Text className="font-sans-medium text-sm text-text-primary">
            Cumulative GWA
          </Text>
          <Text className="font-mono-semibold text-sm text-accent">4.60</Text>
        </View>
        <Rule />

        <View className="flex-row items-center justify-between px-5 py-3.5">
          <Text className="font-sans-medium text-sm text-text-primary">Scale</Text>
          <Text className="font-mono text-xs text-text-primary">1.0 – 5.0</Text>
        </View>
        <Rule />

        <View className="flex-row items-center justify-between px-5 py-3.5">
          <Text className="font-sans-medium text-sm text-text-primary">
            NSTP Exclusion
          </Text>
          <Text className="font-mono text-xs text-status-on-track">
            Active · 6.0u excluded
          </Text>
        </View>
        <Rule strong />

        {/* REMINDERS */}
        <SectionBand label="Reminders" right={activeLeadSummary} />

        <View className="flex-row border-b border-border">
          {LEAD_TIMES.map((key, idx) => {
            const active = leadTimes[key];
            const isLast = idx === LEAD_TIMES.length - 1;
            return (
              <Pressable
                key={key}
                onPress={() => toggleLeadTime(key)}
                accessibilityLabel={`Toggle ${key} reminder`}
                className={`flex-1 py-4 items-center justify-center relative ${
                  active ? 'bg-surface' : 'bg-bg'
                } ${isLast ? '' : 'border-r border-hairline'}`}
              >
                {active ? (
                  <View className="absolute top-0 left-0 right-0 h-[2px] bg-accent" />
                ) : null}
                <Text
                  className={`font-mono-semibold text-sm ${
                    active ? 'text-text-primary' : 'text-text-dim'
                  }`}
                >
                  {key}
                </Text>
                <Text
                  className={`font-mono text-[10px] tracking-wider uppercase mt-1 ${
                    active ? 'text-accent' : 'text-text-dim'
                  }`}
                >
                  {active ? 'ON' : 'OFF'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* BACKUP & DATA */}
        <SectionBand label="Backup & Data" right="LOCAL ONLY" />

        {BACKUP_ROWS.map((row, idx) => {
          const Icon = row.Icon;
          const isSelected = lastBackupAction === row.key;
          const isLast = idx === BACKUP_ROWS.length - 1;

          return (
            <View key={row.key}>
              <Pressable
                onPress={() => setLastBackupAction(row.key)}
                className="flex-row items-center justify-between px-5 py-3.5 active:bg-surface"
              >
                <View className="flex-row items-center gap-3.5 flex-1">
                  <Icon
                    size={16}
                    strokeWidth={1.75}
                    color={isSelected ? colors.accent : colors.textMuted}
                  />
                  <View className="flex-1">
                    <Text className="font-sans-medium text-sm text-text-primary">
                      {row.label}
                    </Text>
                    <Text
                      className={`font-mono text-[11px] mt-0.5 ${
                        isSelected ? 'text-accent' : 'text-text-muted'
                      }`}
                    >
                      {isSelected ? row.tappedHint : row.defaultHint}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} strokeWidth={1.75} color={colors.textDim} />
              </Pressable>
              {isLast ? <Rule strong /> : <Rule />}
            </View>
          );
        })}

        {/* CURRICULUM */}
        <SectionBand label="Curriculum" />

        <View className="px-5 py-3.5">
          <Text className="font-sans-medium text-sm text-text-primary">
            BS CpE (2018–2019) · Software Development Track
          </Text>
          <Text className="font-mono text-[11px] text-text-muted mt-1">
            193.0u Total · 187.0u GWA · 6.0u NSTP
          </Text>
        </View>
        <Rule />

        <View className="flex-row items-center justify-between px-5 py-3.5">
          <Text className="font-sans-medium text-sm text-text-primary">Version</Text>
          <Text className="font-mono text-xs text-text-muted">v1.0.0</Text>
        </View>
        <Rule />
      </ScrollView>
    </SafeAreaView>
  );
}
