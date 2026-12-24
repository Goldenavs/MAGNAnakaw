import { type Href, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Rule } from '@/components/ui/Rule';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { VernierMeter } from '@/components/ui/VernierMeter';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_RADAR_EVENTS,
  type ActiveSubjectUi,
} from '@/data/mockUi';
import { colors } from '@/theme/tokens';

const STATUS_BAR_COLOR: Record<ActiveSubjectUi['status'], string> = {
  'on-track': colors.onTrack,
  buffer: colors.bufferZone,
  'at-risk': colors.atRisk,
};

const NEXT_UP_EVENTS = MOCK_RADAR_EVENTS.slice(0, 3);
const TOTAL_UNITS = MOCK_ACTIVE_SUBJECTS.reduce((sum, s) => sum + s.units, 0);

const SUBJECT_ROWS: [ActiveSubjectUi, ActiveSubjectUi | undefined][] = [];
for (let i = 0; i < MOCK_ACTIVE_SUBJECTS.length; i += 2) {
  SUBJECT_ROWS.push([MOCK_ACTIVE_SUBJECTS[i], MOCK_ACTIVE_SUBJECTS[i + 1]]);
}

export default function MissionControlScreen() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader
        title="MAGNAnakaw"
        right={
          <Pressable
            onPress={() => router.push('/settings' as Href)}
            hitSlop={10}
            accessibilityLabel="Settings"
            className="p-1 active:opacity-60"
          >
            <Settings size={19} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Monolithic Hero Telemetry */}
        <View className="px-5 py-7 flex-row items-center">
          <View className="flex-1 pr-5">
            <Text
              style={{
                fontSize: 64,
                lineHeight: 68,
                fontVariant: ['tabular-nums'],
              }}
              className="font-mono-bold text-text-primary tracking-tighter"
            >
              4.64
            </Text>
            <Text className="font-mono text-xs text-text-muted mt-1">Cumulative GWA</Text>
          </View>

          <View className="w-[1px] self-stretch bg-border" />

          <View className="pl-5 justify-center gap-4 min-w-[116px]">
            <View>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono-semibold text-xl text-text-primary leading-6"
              >
                4.79
              </Text>
              <Text className="font-mono text-xs text-text-muted mt-0.5">Sem</Text>
            </View>

            <View className="h-[1px] bg-hairline" />

            <View>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono-semibold text-xl text-status-on-track leading-6"
              >
                +0.04
              </Text>
              <Text className="font-mono text-xs text-text-muted mt-0.5">Buffer</Text>
            </View>
          </View>
        </View>

        <Rule strong />

        {/* Calibrated Deficit Budget */}
        <View className="px-5 py-5 gap-3">
          <View className="flex-row items-baseline justify-between">
            <Text className="font-sans-medium text-sm text-text-primary">
              Points Left
            </Text>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="font-mono-semibold text-sm text-text-primary"
            >
              3.12 / 4.59
            </Text>
          </View>

          <VernierMeter remaining={3.12} total={4.59} tone="accent" />
        </View>

        <Rule strong />

        {/* Next-Up Radar */}
        <View className="pt-5">
          <View className="px-5 pb-3 flex-row items-baseline justify-between">
            <Text className="font-display text-base text-text-primary tracking-tight">
              Next Up
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/radar' as Href)}
              hitSlop={8}
              className="active:opacity-60"
            >
              <Text className="font-mono text-xs text-text-muted">Radar →</Text>
            </Pressable>
          </View>

          <Rule />

          {NEXT_UP_EVENTS.map((ev, index) => (
            <View key={ev.id}>
              <Pressable
                onPress={() => router.push(`/subject/${ev.subjectCode}` as Href)}
                className="flex-row items-stretch active:bg-surface"
              >
                <View style={{ backgroundColor: ev.colorHex }} className="w-[3px]" />
                <View className="flex-1 flex-row items-center justify-between pl-4 pr-5 py-3.5 gap-3">
                  <View className="flex-1 gap-1">
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="font-mono text-xs text-text-muted"
                    >
                      {ev.subjectCode} · {ev.weightPct.toFixed(1)}%
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-sans-medium text-[15px] text-text-primary"
                    >
                      {ev.title}
                    </Text>
                  </View>

                  <View className="items-end gap-1">
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="font-mono-semibold text-sm text-text-primary"
                    >
                      {ev.countdown}
                    </Text>
                    <Text className="font-mono text-[11px] text-text-dim">
                      {ev.dueLabel}
                    </Text>
                  </View>
                </View>
              </Pressable>
              {index < NEXT_UP_EVENTS.length - 1 ? <Rule /> : null}
            </View>
          ))}
        </View>

        <Rule strong />

        {/* Active Term Strip */}
        <View className="pt-5">
          <View className="px-5 pb-3 flex-row items-baseline justify-between">
            <Text className="font-display text-base text-text-primary tracking-tight">
              Active Term
            </Text>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="font-mono text-xs text-text-muted"
            >
              {MOCK_ACTIVE_SUBJECTS.length} subjects · {TOTAL_UNITS.toFixed(1)}u
            </Text>
          </View>

          <View className="border-t border-border">
            {SUBJECT_ROWS.map(([left, right]) => (
              <View key={left.code} className="flex-row border-b border-border">
                <SubjectCell
                  subject={left}
                  onPress={() => router.push(`/subject/${left.code}` as Href)}
                />
                <View className="w-[1px] bg-border" />
                {right ? (
                  <SubjectCell
                    subject={right}
                    onPress={() => router.push(`/subject/${right.code}` as Href)}
                  />
                ) : (
                  <View className="flex-1 bg-bg" />
                )}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface SubjectCellProps {
  subject: ActiveSubjectUi;
  onPress: () => void;
}

function SubjectCell({ subject, onPress }: SubjectCellProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 bg-bg active:bg-surface justify-between"
    >
      <View className="px-4 pt-3.5 pb-3 gap-2">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View style={{ backgroundColor: subject.colorHex }} className="w-[3px] h-3" />
            <Text className="font-mono-semibold text-xs text-text-primary">
              {subject.code}
            </Text>
          </View>
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="font-mono text-[11px] text-text-dim"
          >
            {subject.units.toFixed(1)}u
          </Text>
        </View>

        <Text numberOfLines={1} className="font-sans text-xs text-text-muted">
          {subject.name}
        </Text>

        <View className="flex-row items-baseline justify-between pt-1">
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="font-mono-bold text-2xl text-text-primary"
          >
            {subject.official.toFixed(1)}
          </Text>
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="font-mono text-[11px] text-text-muted"
          >
            {subject.standingPct.toFixed(1)}%
          </Text>
        </View>
      </View>

      <View
        style={{ backgroundColor: STATUS_BAR_COLOR[subject.status] }}
        className="h-[2px] w-full"
      />
    </Pressable>
  );
}
